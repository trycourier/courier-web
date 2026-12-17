import fetchMock from 'jest-fetch-mock';
import { ConversationsClient } from '../client/conversations-client';
import { CourierClientOptions } from '../client/courier-client';
import { CourierInboxSocket } from '../socket/courier-inbox-socket';
import { ConversationsChange } from '../types/conversations';
import { ProductEventEnvelope } from '../types/socket/protocol/messages';
import { CourierUserAgent } from '../utils/courier-user-agent';
import { Logger } from '../utils/logger';

// Self-contained: fetch is mocked and the socket is a stand-in that the tests drive.
const REST = 'https://api.test';
const USER = 'user-1';

function options(jwt = 'test-jwt'): CourierClientOptions {
  return {
    jwt,
    accessToken: jwt,
    userId: USER,
    connectionId: 'cid',
    logger: new Logger(false),
    apiUrls: { courier: { rest: REST, graphql: '' }, inbox: { graphql: '', webSocket: '' } },
    courierUserAgent: new CourierUserAgent('cid', 'test', 'test'),
  };
}

class FakeSocket {
  isOpen = false;
  isConnecting = false;
  events: ((e: ProductEventEnvelope) => void)[] = [];
  connection: ((open: boolean) => void)[] = [];
  connect = jest.fn(async () => this.setOpen(true));
  addProductEventListener(l: (e: ProductEventEnvelope) => void) { this.events.push(l); return () => { this.events = this.events.filter(x => x !== l); }; }
  addConnectionListener(l: (open: boolean) => void) { this.connection.push(l); return () => { this.connection = this.connection.filter(x => x !== l); }; }
  setOpen(open: boolean) { this.isOpen = open; this.connection.forEach(l => l(open)); }
  emit(type: string, data: Record<string, unknown>) { this.events.forEach(l => l({ type, data })); }
}

const viewer = { role: 'member', responder: false, can_write: true, unread_count: 0, read_seq: 0 };
const conversation = (lastSeq: number, extra: Record<string, unknown> = {}) => ({
  id: 'conv_1', status: 'open', topic: 'billing', tenant_id: null, external_ref: null,
  metadata: { some_key: 'kept as is' }, initiated_by: { type: 'user', user_id: USER },
  last_seq: lastSeq, last_message_at: null, awaiting_reply_since: null, participant_count: 1,
  created_at: '2026-12-17T00:00:00.000Z', updated_at: '2026-12-17T00:00:00.000Z',
  viewer: { ...viewer, unread_count: lastSeq }, ...extra,
});
const message = (seq: number, id = `cmsg_${seq}`) => ({
  id, seq, sender: { type: 'user', user_id: USER, role: 'member', display_name: null },
  content: { type: 'text', text: `m${seq}` }, created_at: '2026-12-17T00:00:00.000Z', redacted_at: null,
});
const page = (results: unknown[], hasMore = false) => ({ results, paging: { has_more: hasMore, cursor: hasMore ? 'next' : null } });

/** Routes each request by method + path (query ignored) to the next queued response. */
function serve(routes: Record<string, unknown[]>) {
  fetchMock.mockResponse(async req => {
    const url = new URL(req.url);
    const key = `${req.method} ${url.pathname}`;
    const body = routes[key]?.shift();
    if (body === undefined) {
      throw new Error(`Unexpected request ${key}`);
    }
    return JSON.stringify(body);
  });
}

const requests = () => fetchMock.mock.calls.map(([req]) => {
  const r = req as Request;
  return `${r.method} ${r.url.replace(REST, '')}`;
});
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('ConversationsClient', () => {
  let socket: FakeSocket;
  let client: ConversationsClient;
  let changes: ConversationsChange[];

  beforeEach(() => {
    fetchMock.resetMocks();
    fetchMock.doMock();
    socket = new FakeSocket();
    client = new ConversationsClient(options(), socket as unknown as CourierInboxSocket);
    changes = [];
    client.addListener(c => changes.push(c));
  });

  afterEach(() => {
    client.disconnect();
    jest.useRealTimers();
    fetchMock.dontMock();
  });

  describe('REST', () => {
    it('lists with snake_case filters and returns camelCase, leaving metadata keys alone', async () => {
      serve({ 'GET /client/conversations': [page([conversation(2, { last_message: message(2) })], true)] });

      const list = await client.getConversations({ status: 'open', awaitingReply: true, limit: 10 });

      expect(requests()).toEqual(['GET /client/conversations?status=open&awaiting_reply=true&limit=10']);
      expect((fetchMock.mock.calls[0][0] as Request).headers.get('Authorization')).toBe('Bearer test-jwt');
      expect(list.paging).toEqual({ hasMore: true, cursor: 'next' });
      expect(list.results[0]).toMatchObject({
        lastSeq: 2,
        metadata: { some_key: 'kept as is' },
        initiatedBy: { userId: USER },
        viewer: { canWrite: true, unreadCount: 2, readSeq: 0 },
        lastMessage: { seq: 2, sender: { userId: USER, displayName: null }, createdAt: expect.any(String) },
      });
    });

    it('creates with an Idempotency-Key and the {topic, message} body', async () => {
      serve({ 'POST /client/conversations': [conversation(1)] });

      await client.createConversation({ topic: 'billing', text: 'hi', idempotencyKey: 'key-1' });

      const req = fetchMock.mock.calls[0][0] as Request;
      expect(req.headers.get('Idempotency-Key')).toBe('key-1');
      expect(JSON.parse(await req.text())).toEqual({ topic: 'billing', message: { content: { type: 'text', text: 'hi' } } });
    });

    it('generates an Idempotency-Key when none is given', async () => {
      serve({ 'POST /client/conversations': [conversation(1)] });
      await client.createConversation({ topic: 'billing', text: 'hi' });
      expect((fetchMock.mock.calls[0][0] as Request).headers.get('Idempotency-Key')).toMatch(/^.{21}$/);
    });

    it('surfaces the error field, e.g. a topic not on the allowlist', async () => {
      fetchMock.mockResponseOnce(JSON.stringify({ type: 'invalid_request_error', message: "This topic isn't allowed", field: 'topic' }), { status: 400 });
      await expect(client.createConversation({ topic: 'nope', text: 'hi' })).rejects.toMatchObject({ code: 400, type: 'invalid_request_error', field: 'topic' });
    });

    it('reads history, marks read and gets the unread count', async () => {
      serve({
        'GET /client/conversations/conv_1': [conversation(3)],
        'GET /client/conversations/conv_1/messages': [page([message(1), message(2)])],
        'POST /client/conversations/conv_1/read': [{}],
        'GET /client/conversations/unread-count': [{ unread_count: 4 }],
      });

      await client.getConversation('conv_1');
      await client.getMessages('conv_1', { before: 3, limit: 2 });
      await client.markRead('conv_1', 2);
      expect(await client.getUnreadCount()).toBe(4);

      expect(requests()).toContain('GET /client/conversations/conv_1/messages?before=3&limit=2');
      expect(JSON.parse(await (fetchMock.mock.calls[2][0] as Request).text())).toEqual({ seq: 2 });
      expect(changes.filter(c => c.type === 'conversation').at(-1)).toMatchObject({ conversation: { viewer: { readSeq: 2, unreadCount: 1 } } });
    });
  });

  describe('sending', () => {
    it('shows a pending message, fills read_through, then swaps in the confirmed one', async () => {
      serve({
        'GET /client/conversations/conv_1/messages': [page([message(1), message(2)])],
        'POST /client/conversations/conv_1/messages': [message(3)],
      });
      await client.getMessages('conv_1');

      const sent = client.sendMessage('conv_1', { text: 'hello', idempotencyKey: 'k' });
      const pending = changes.at(-1);
      expect(pending).toMatchObject({ type: 'messages', pending: [{ idempotencyKey: 'k', status: 'sending' }] });
      await sent;

      const req = fetchMock.mock.calls[1][0] as Request;
      expect(req.headers.get('Idempotency-Key')).toBe('k');
      expect(JSON.parse(await req.text())).toEqual({ content: { type: 'text', text: 'hello' }, read_through: 2 });
      expect(changes.at(-1)).toMatchObject({ type: 'messages', pending: [], messages: [{ seq: 1 }, { seq: 2 }, { seq: 3 }] });
    });

    it('keeps a failed send as failed, and a retry with its key replaces it', async () => {
      fetchMock.mockResponseOnce(JSON.stringify({ type: 'api_error', message: 'nope' }), { status: 409 });
      await expect(client.sendMessage('conv_1', { text: 'hello', idempotencyKey: 'k' })).rejects.toBeDefined();
      expect(changes.at(-1)).toMatchObject({ pending: [{ idempotencyKey: 'k', status: 'failed' }] });

      fetchMock.mockResponseOnce(JSON.stringify(message(1)));
      await client.sendMessage('conv_1', { text: 'hello', idempotencyKey: 'k' });
      expect(changes.at(-1)).toMatchObject({ pending: [], messages: [{ seq: 1 }] });
    });

    it("doesn't refetch messages for its own send's real-time event", async () => {
      let confirm!: (body: string) => void;
      fetchMock.mockResponseOnce(JSON.stringify(page([message(1)])));
      await client.getMessages('conv_1');
      await client.connect();

      fetchMock.mockResponseOnce(() => new Promise(resolve => { confirm = resolve; }));
      const sent = client.sendMessage('conv_1', { text: 'hi' });
      // The event beats the POST response.
      socket.emit('conversation:message:created', { conversation_id: 'conv_1', message_id: 'cmsg_2', seq: 2 });
      fetchMock.mockResponseOnce(JSON.stringify(conversation(2)));
      confirm(JSON.stringify(message(2)));
      await sent;
      await flush();
      await flush();

      expect(requests()).toEqual([
        'GET /client/conversations/conv_1/messages',
        'POST /client/conversations/conv_1/messages',
        'GET /client/conversations/conv_1',
      ]);
    });
  });

  describe('real-time', () => {
    beforeEach(async () => {
      await client.connect();
    });

    it('fetches new messages for a held conversation by after=seq', async () => {
      serve({
        'GET /client/conversations/conv_1/messages': [page([message(1)]), page([message(2), message(3)])],
        'GET /client/conversations/conv_1': [conversation(3)],
      });
      await client.getMessages('conv_1');

      socket.emit('conversation:message:created', { conversation_id: 'conv_1', message_id: 'cmsg_3', seq: 3 });
      await flush();
      await flush();

      expect(requests()).toContain('GET /client/conversations/conv_1/messages?after=1');
      expect(changes.filter(c => c.type === 'messages').at(-1)).toMatchObject({ messages: [{ seq: 1 }, { seq: 2 }, { seq: 3 }] });
    });

    it('refreshes a conversation on conversation:updated and ignores unknown events', async () => {
      serve({ 'GET /client/conversations/conv_1': [conversation(1, { status: 'closed' })] });

      socket.emit('conversation:updated', { conversation_id: 'conv_1', change: 'status' });
      socket.emit('conversation:something_new', { conversation_id: 'conv_1' });
      socket.emit('other:thing', { conversation_id: 'conv_1' });
      await flush();

      expect(requests()).toEqual(['GET /client/conversations/conv_1']);
      expect(changes.at(-1)).toMatchObject({ type: 'conversation', conversation: { status: 'closed' } });
    });

    it("applies the viewer's own read from another tab", async () => {
      serve({ 'GET /client/conversations/conv_1': [conversation(5)] });
      await client.getConversation('conv_1');

      socket.emit('conversation:read', { conversation_id: 'conv_1', user_id: USER, read_seq: 4 });

      expect(changes.slice(-2)).toEqual([
        expect.objectContaining({ type: 'conversation', conversation: expect.objectContaining({ viewer: expect.objectContaining({ readSeq: 4, unreadCount: 1 }) }) }),
        { type: 'read', conversationId: 'conv_1', userId: USER, readSeq: 4 },
      ]);
    });
  });

  describe('connection', () => {
    it("doesn't connect a socket that's already open, and never polls while connected", async () => {
      jest.useFakeTimers();
      socket.isOpen = true;
      await client.connect();
      jest.advanceTimersByTime(10 * 60_000);
      expect(socket.connect).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('polls only while disconnected, then catches up on reconnect so held state matches the server', async () => {
      jest.useFakeTimers();
      serve({
        'GET /client/conversations/conv_1/messages': [page([message(1)]), page([message(2)], true), page([message(3)])],
        'GET /client/conversations': [page([conversation(1)]), page([conversation(3)])],
      });
      await client.getMessages('conv_1');
      await client.connect();

      socket.setOpen(false);
      expect(changes.at(-1)).toEqual({ type: 'connection', connected: false });
      await jest.advanceTimersByTimeAsync(30_000);
      expect(requests().filter(r => r === 'GET /client/conversations')).toHaveLength(1);

      socket.setOpen(true);
      await jest.advanceTimersByTimeAsync(0);
      expect(requests().slice(-3)).toEqual([
        'GET /client/conversations',
        'GET /client/conversations/conv_1/messages?after=1',
        'GET /client/conversations/conv_1/messages?after=2',
      ]);
      expect(changes.filter(c => c.type === 'messages').at(-1)).toMatchObject({ messages: [{ seq: 1 }, { seq: 2 }, { seq: 3 }] });

      const before = fetchMock.mock.calls.length;
      await jest.advanceTimersByTimeAsync(5 * 60_000);
      expect(fetchMock.mock.calls.length).toBe(before);
    });

    it('stops listening and polling on disconnect', async () => {
      jest.useFakeTimers();
      await client.connect();
      client.disconnect();
      socket.setOpen(false);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(socket.connection).toHaveLength(0);
      expect(socket.events).toHaveLength(0);
    });

    it('stops polling and reports token_expired when the JWT expires', async () => {
      jest.useFakeTimers();
      const exp = Math.floor(Date.now() / 1000) + 60;
      const jwt = `h.${btoa(JSON.stringify({ exp })).replace(/=+$/, '')}.s`;
      client = new ConversationsClient(options(jwt), socket as unknown as CourierInboxSocket);
      client.addListener(c => changes.push(c));
      await client.connect();
      socket.setOpen(false);

      await jest.advanceTimersByTimeAsync(60_000);
      expect(changes.at(-1)).toEqual({ type: 'token_expired' });

      fetchMock.mockClear();
      await jest.advanceTimersByTimeAsync(5 * 60_000);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
});
