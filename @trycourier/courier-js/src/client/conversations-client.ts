import { CourierInboxSocket } from '../socket/courier-inbox-socket';
import {
  Conversation,
  ConversationList,
  ConversationMessage,
  ConversationMessageList,
  ConversationNote,
  ConversationNoteList,
  ConversationPendingMessage,
  ConversationsChange,
  ConversationStatus,
} from '../types/conversations';
import { ProductEventEnvelope } from '../types/socket/protocol/messages';
import { http } from '../utils/request';
import { UUID } from '../utils/uuid';
import { Client } from './client';
import { CourierClientOptions } from './courier-client';

/**
 * Conversations: two-way threads between a customer's users.
 *
 * The REST methods work on their own. Call {@link ConversationsClient.connect} to also get real-time
 * updates over the shared Inbox socket: courier-js then keeps what it has fetched up to date, polls
 * while the socket is down, catches up after a reconnect, and reports every change to
 * {@link ConversationsClient.addListener} listeners.
 */
export class ConversationsClient extends Client {
  /** How often to catch up while the socket is down. Never polls while it's connected. */
  private static readonly POLL_INTERVAL_MILLIS = 30_000;

  /** setTimeout fires at once for longer delays. */
  private static readonly MAX_TIMEOUT_MILLIS = 2_147_483_647;

  private readonly conversations = new Map<string, Conversation>();

  /**
   * Confirmed messages by `seq`, for conversations whose messages the app has fetched. Only these
   * are kept up to date, since nobody is looking at the others.
   */
  private readonly messages = new Map<string, ConversationMessage[]>();
  private readonly pending = new Map<string, ConversationPendingMessage[]>();

  /** Team notes by id, for conversations whose notes the app has fetched. Staff only. */
  private readonly notes = new Map<string, Map<string, ConversationNote>>();

  /** Sends still in flight per conversation, so real-time events for them wait for their ids. */
  private readonly sends = new Map<string, Set<Promise<unknown>>>();

  private listeners: ((change: ConversationsChange) => void)[] = [];
  private detachFromSocket: (() => void)[] = [];
  private pollIntervalId: number | null = null;
  private expiryTimeoutId: number | null = null;
  private wasDisconnected = false;
  private tokenExpired = false;

  constructor(options: CourierClientOptions, private readonly socket: CourierInboxSocket) {
    super(options);
  }

  /** Lists the signed-in user's conversations, each with `lastMessage` and `viewer`. */
  public async getConversations(props?: {
    status?: ConversationStatus;
    /** Only conversations waiting for a responder's reply (`true`) or not (`false`). */
    awaitingReply?: boolean;
    /** Staff only: done (`true`) or not (`false`) conversations. */
    done?: boolean;
    /** Staff only: `me`, `none` (unassigned) or a user ID. */
    assignee?: string;
    /** 1-100, default 25. */
    limit?: number;
    cursor?: string;
  }): Promise<ConversationList> {
    const list: ConversationList = await this.request('GET', '', {
      query: {
        status: props?.status,
        awaiting_reply: props?.awaitingReply,
        done: props?.done,
        assignee: props?.assignee,
        limit: props?.limit,
        cursor: props?.cursor,
      },
    });
    list.results.forEach(conversation => this.setConversation(conversation));
    return list;
  }

  /** Reads one conversation, with its participants, the others' `readPositions` and `viewer`. */
  public async getConversation(conversationId: string): Promise<Conversation> {
    const conversation: Conversation = await this.request('GET', `/${encodeURIComponent(conversationId)}`);
    this.setConversation(conversation);
    return conversation;
  }

  /**
   * Starts a conversation with a first message. The workspace must allow browser creates and list
   * `topic`; otherwise this throws a 400 whose `field` is `topic`.
   *
   * Pass the same `idempotencyKey` to retry safely; one is generated if omitted.
   */
  public async createConversation(props: {
    topic: string;
    text: string;
    /** A short title, 1-72 characters. */
    subject?: string;
    idempotencyKey?: string;
  }): Promise<Conversation> {
    const conversation: Conversation = await this.request('POST', '', {
      body: {
        topic: props.topic,
        ...(props.subject !== undefined && { subject: props.subject }),
        message: { content: { type: 'text', text: props.text } },
      },
      idempotencyKey: props.idempotencyKey ?? UUID.nanoid(),
    });
    this.setConversation(conversation);
    return conversation;
  }

  /**
   * Reads messages by `seq`: `after` for newer ones, `before` for older history. courier-js keeps
   * a conversation's messages up to date from the first time they're fetched.
   */
  public async getMessages(
    conversationId: string,
    props?: { after?: number; before?: number; limit?: number }
  ): Promise<ConversationMessageList> {
    const page: ConversationMessageList = await this.request('GET', `/${encodeURIComponent(conversationId)}/messages`, {
      query: { after: props?.after, before: props?.before, limit: props?.limit },
    });
    this.addMessages(conversationId, page.results);
    return page;
  }

  /**
   * Sends a text message. It shows as a pending message right away and is replaced by the real one
   * once the API confirms it; on failure it stays pending with status `failed` and this throws.
   * Retry by sending again with the failed message's `idempotencyKey`.
   *
   * `read_through` is set to the newest message held for the conversation, since the sender has seen it.
   */
  public async sendMessage(
    conversationId: string,
    props: { text: string; idempotencyKey?: string }
  ): Promise<ConversationMessage> {
    const idempotencyKey = props.idempotencyKey ?? UUID.nanoid();
    const content = { type: 'text', text: props.text };
    const readThrough = this.newestSeq(conversationId);
    this.setPending(conversationId, { idempotencyKey, content, status: 'sending' });

    const send: Promise<ConversationMessage> = this.request('POST', `/${encodeURIComponent(conversationId)}/messages`, {
      body: { content, ...(readThrough !== undefined && { read_through: readThrough }) },
      idempotencyKey,
    });
    const sends = this.sends.get(conversationId) ?? new Set();
    this.sends.set(conversationId, sends.add(send));

    try {
      const message = await send;
      this.removePending(conversationId, idempotencyKey);
      this.addMessages(conversationId, [message]);
      return message;
    } catch (error) {
      this.setPending(conversationId, { idempotencyKey, content, status: 'failed' });
      throw error;
    } finally {
      sends.delete(send);
    }
  }

  /** Marks the conversation read up to `seq` for the signed-in user. */
  public async markRead(conversationId: string, seq: number): Promise<void> {
    await this.request('POST', `/${encodeURIComponent(conversationId)}/read`, {
      body: { seq },
      validCodes: [200, 201, 204],
    });
    this.setReadSeq(conversationId, seq);
  }

  /** Staff only: marks the conversation done, or not done. A non-responder gets a 403. */
  public async setDone(conversationId: string, done: boolean): Promise<Conversation> {
    return this.patch(conversationId, { done });
  }

  /**
   * Staff only: assigns the conversation to a user, or unassigns it with `null`. Pass
   * `expectedAssigneeId` to change it only if it's still assigned to that user (or unassigned, for
   * `null`); otherwise this throws a 409 whose `field` is `expected_assignee_id`.
   */
  public async assign(
    conversationId: string,
    assigneeId: string | null,
    props?: { expectedAssigneeId?: string | null }
  ): Promise<Conversation> {
    return this.patch(conversationId, {
      assignee_id: assigneeId,
      ...(props?.expectedAssigneeId !== undefined && { expected_assignee_id: props.expectedAssigneeId }),
    });
  }

  /**
   * Staff only: reads team notes, newest first. A non-responder gets a 404. courier-js keeps a
   * conversation's notes up to date from the first time they're fetched.
   */
  public async getNotes(conversationId: string, props?: { cursor?: string; limit?: number }): Promise<ConversationNoteList> {
    const page: ConversationNoteList = await this.request('GET', `/${encodeURIComponent(conversationId)}/notes`, {
      query: { cursor: props?.cursor, limit: props?.limit },
    });
    this.addNotes(conversationId, page.results);
    return page;
  }

  /**
   * Staff only: adds a team note (1-1,000 characters) only responders see. Pass the same
   * `idempotencyKey` to retry safely; one is generated if omitted.
   */
  public async addNote(conversationId: string, props: { text: string; idempotencyKey?: string }): Promise<ConversationNote> {
    const note: ConversationNote = await this.request('POST', `/${encodeURIComponent(conversationId)}/notes`, {
      body: { content: { type: 'text', text: props.text } },
      idempotencyKey: props.idempotencyKey ?? UUID.nanoid(),
    });
    this.addNotes(conversationId, [note]);
    return note;
  }

  /** The badge total: unread messages across the signed-in user's conversations. */
  public async getUnreadCount(): Promise<number> {
    const response: { unreadCount: number } = await this.request('GET', '/unread-count');
    return response.unreadCount;
  }

  /**
   * Listens for changes to what courier-js holds: conversations, messages, reads, the connection
   * and token expiry.
   *
   * @returns A function that removes this listener
   */
  public addListener(listener: (change: ConversationsChange) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Starts real-time updates on the shared Inbox socket, connecting it if needed. While the socket
   * is down courier-js polls, and once it's back it catches up, so held state matches the server.
   */
  public async connect(): Promise<void> {
    if (this.detachFromSocket.length === 0) {
      this.detachFromSocket = [
        this.socket.addProductEventListener(event => { void this.handleEvent(event); }),
        this.socket.addConnectionListener(open => this.handleConnection(open)),
      ];
      this.scheduleTokenExpiry();
    }

    if (this.socket.isOpen || this.socket.isConnecting) {
      return;
    }

    try {
      await this.socket.connect();
    } catch {
      // The socket's close handler starts polling and the socket retries on its own.
      this.options.logger.warn('Conversations: the real-time connection failed; polling until it is back.');
    }
  }

  /** Stops real-time updates and polling. Leaves the socket open, since Inbox shares it. */
  public disconnect(): void {
    this.detachFromSocket.forEach(detach => detach());
    this.detachFromSocket = [];
    this.stopPolling();
    if (this.expiryTimeoutId !== null) {
      window.clearTimeout(this.expiryTimeoutId);
      this.expiryTimeoutId = null;
    }
  }

  /**
   * Catches up with the server: re-reads the first page of conversations, then fetches the new
   * messages of each held conversation whose `lastSeq` moved. Runs on its own after a reconnect
   * and while polling.
   */
  public async sync(): Promise<void> {
    const { results } = await this.getConversations();
    await Promise.all(
      results
        .filter(c => this.messages.has(c.id) && c.lastSeq > (this.newestSeq(c.id) ?? 0))
        .map(c => this.fetchMessagesThrough(c.id, c.lastSeq))
    );
  }

  private async handleEvent({ type, data }: ProductEventEnvelope): Promise<void> {
    const conversationId = data?.conversation_id;
    if (!type.startsWith('conversation:') || typeof conversationId !== 'string') {
      return;
    }

    try {
      switch (type) {
        case 'conversation:created':
        case 'conversation:updated':
          // `change` may be topic, subject, status, participants, done or assignee: all live on the conversation.
          await this.getConversation(conversationId);
          break;

        case 'conversation:note:created':
          // Notes are newest first, so the first page has the new one.
          if (this.notes.has(conversationId) && !this.notes.get(conversationId)?.has(data?.note_id as string)) {
            await this.getNotes(conversationId);
          }
          break;

        case 'conversation:message:created': {
          // The sender's own tab hears its sends too: wait for their ids before deciding to fetch.
          await Promise.allSettled(this.sends.get(conversationId) ?? []);
          const conversation = await this.getConversation(conversationId);
          const held = this.messages.get(conversationId);
          if (held && !held.some(m => m.id === data?.message_id)) {
            await this.fetchMessagesThrough(conversationId, conversation.lastSeq);
          }
          break;
        }

        case 'conversation:read': {
          const { user_id: userId, read_seq: readSeq } = data ?? {};
          if (typeof userId !== 'string' || typeof readSeq !== 'number') {
            return;
          }
          if (userId === this.options.userId) {
            this.setReadSeq(conversationId, readSeq);
          } else {
            this.setReadPosition(conversationId, userId, readSeq);
          }
          this.emit({ type: 'read', conversationId, userId, readSeq });
          break;
        }
      }
    } catch (error) {
      this.options.logger.error(`Conversations: failed to handle ${type}`, error);
    }
  }

  private handleConnection(open: boolean): void {
    this.emit({ type: 'connection', connected: open });

    if (!open) {
      this.wasDisconnected = true;
      this.startPolling();
      return;
    }

    this.stopPolling();
    if (this.wasDisconnected) {
      this.wasDisconnected = false;
      void this.syncLogged();
    }
  }

  private startPolling(): void {
    if (this.pollIntervalId !== null || this.tokenExpired) {
      return;
    }
    this.pollIntervalId = window.setInterval(() => { void this.syncLogged(); }, ConversationsClient.POLL_INTERVAL_MILLIS);
  }

  private stopPolling(): void {
    if (this.pollIntervalId !== null) {
      window.clearInterval(this.pollIntervalId);
      this.pollIntervalId = null;
    }
  }

  private async syncLogged(): Promise<void> {
    try {
      await this.sync();
    } catch (error) {
      this.options.logger.error('Conversations: catch-up failed', error);
    }
  }

  /**
   * V0: an expired JWT's socket stays open but stops receiving, and polling would only get 401s,
   * so stop both and tell the app to sign in with a fresh JWT.
   */
  private scheduleTokenExpiry(): void {
    const expiresAt = jwtExpiryMillis(this.options.jwt);
    if (expiresAt === undefined) {
      return;
    }
    const delay = Math.max(0, expiresAt - Date.now());
    // ponytail: tokens living longer than ~24 days get no expiry handling; re-arm the timer if that matters.
    if (delay > ConversationsClient.MAX_TIMEOUT_MILLIS) {
      return;
    }
    this.expiryTimeoutId = window.setTimeout(() => {
      this.tokenExpired = true;
      this.stopPolling();
      this.emit({ type: 'token_expired' });
    }, delay);
  }

  /** Fetches newer messages until `lastSeq` is held. */
  private async fetchMessagesThrough(conversationId: string, lastSeq: number): Promise<void> {
    let after = this.newestSeq(conversationId) ?? 0;
    while (after < lastSeq) {
      const page = await this.getMessages(conversationId, { after });
      const newest = this.newestSeq(conversationId) ?? 0;
      if (!page.paging.hasMore || newest <= after) {
        return;
      }
      after = newest;
    }
  }

  private setConversation(conversation: Conversation): void {
    // A get has participants but no lastMessage and a list the reverse: keep the other's field.
    const merged = { ...this.conversations.get(conversation.id), ...conversation };
    const newest = this.messages.get(conversation.id)?.at(-1);
    if (newest && newest.seq > (merged.lastMessage?.seq ?? 0)) {
      merged.lastMessage = newest;
    }
    this.conversations.set(conversation.id, merged);
    this.emit({ type: 'conversation', conversation: merged });
  }

  private setReadSeq(conversationId: string, readSeq: number): void {
    const conversation = this.conversations.get(conversationId);
    if (!conversation || readSeq <= conversation.viewer.readSeq) {
      return;
    }
    const viewer = { ...conversation.viewer, readSeq, unreadCount: Math.max(0, conversation.lastSeq - readSeq) };
    this.setConversation({ ...conversation, viewer });
  }

  /** Keeps another participant's "Seen" position current. */
  private setReadPosition(conversationId: string, userId: string, readSeq: number): void {
    const conversation = this.conversations.get(conversationId);
    if (!conversation?.readPositions) {
      return;
    }
    const others = conversation.readPositions.filter(p => p.userId !== userId);
    const current = conversation.readPositions.find(p => p.userId === userId)?.readSeq ?? 0;
    this.setConversation({ ...conversation, readPositions: [...others, { userId, readSeq: Math.max(current, readSeq) }] });
  }

  private async patch(conversationId: string, body: Record<string, unknown>): Promise<Conversation> {
    const conversation: Conversation = await this.request('PATCH', `/${encodeURIComponent(conversationId)}`, { body });
    this.setConversation(conversation);
    return conversation;
  }

  private addNotes(conversationId: string, notes: ConversationNote[]): void {
    const held = this.notes.get(conversationId) ?? new Map<string, ConversationNote>();
    notes.forEach(note => held.set(note.id, note));
    this.notes.set(conversationId, held);
    this.emit({
      type: 'notes',
      conversationId,
      notes: [...held.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    });
  }

  private addMessages(conversationId: string, messages: ConversationMessage[]): void {
    const bySeq = new Map((this.messages.get(conversationId) ?? []).map(m => [m.seq, m]));
    messages.forEach(m => bySeq.set(m.seq, m));
    this.messages.set(conversationId, [...bySeq.values()].sort((a, b) => a.seq - b.seq));
    this.emitMessages(conversationId);
  }

  private setPending(conversationId: string, message: ConversationPendingMessage): void {
    const pending = (this.pending.get(conversationId) ?? []).filter(p => p.idempotencyKey !== message.idempotencyKey);
    this.pending.set(conversationId, [...pending, message]);
    this.emitMessages(conversationId);
  }

  /** Doesn't emit: the confirmed message is added right after. */
  private removePending(conversationId: string, idempotencyKey: string): void {
    this.pending.set(conversationId, (this.pending.get(conversationId) ?? []).filter(p => p.idempotencyKey !== idempotencyKey));
  }

  private newestSeq(conversationId: string): number | undefined {
    return this.messages.get(conversationId)?.at(-1)?.seq;
  }

  private emitMessages(conversationId: string): void {
    this.emit({
      type: 'messages',
      conversationId,
      messages: [...(this.messages.get(conversationId) ?? [])],
      pending: [...(this.pending.get(conversationId) ?? [])],
    });
  }

  private emit(change: ConversationsChange): void {
    for (const listener of [...this.listeners]) {
      try {
        listener(change);
      } catch (error) {
        this.options.logger.error('Conversations: a listener threw', error);
      }
    }
  }

  private async request(
    method: 'GET' | 'POST' | 'PATCH',
    path: string,
    props?: {
      query?: Record<string, string | number | boolean | undefined>;
      body?: unknown;
      idempotencyKey?: string;
      validCodes?: number[];
    }
  ): Promise<any> {
    const query = new URLSearchParams();
    Object.entries(props?.query ?? {}).forEach(([key, value]) => {
      if (value !== undefined) {
        query.set(key, String(value));
      }
    });
    const search = query.toString();

    const data = await http({
      url: `${this.options.apiUrls.courier.rest}/client/conversations${path}${search ? `?${search}` : ''}`,
      options: this.options,
      method,
      headers: {
        'Authorization': `Bearer ${this.options.accessToken}`,
        ...(props?.idempotencyKey && { 'Idempotency-Key': props.idempotencyKey }),
      },
      body: props?.body,
      validCodes: props?.validCodes ?? [200, 201],
      // Message text and display names are PHI.
      omitBodiesFromLogs: true,
    });
    return camelize(data);
  }
}

/** snake_case keys to camelCase, except inside `metadata`, whose keys are the customer's. */
function camelize(value: unknown): any {
  if (Array.isArray(value)) {
    return value.map(camelize);
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase()),
      key === 'metadata' ? inner : camelize(inner),
    ])
  );
}

/** The JWT's `exp` in milliseconds, if it has one. */
function jwtExpiryMillis(jwt: string | undefined): number | undefined {
  try {
    const payload = JSON.parse(atob(jwt!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : undefined;
  } catch {
    return undefined;
  }
}
