/**
 * Conversations client API types. The API is snake_case on the wire; these are the camelCase
 * shapes courier-js returns. New fields, statuses and event types may appear, so ignore unknown ones.
 */

/** `open` or `closed` today; more states may come. */
export type ConversationStatus = 'open' | 'closed' | (string & {});

/** What the signed-in user can do in a conversation. One field tells a UI which view to draw. */
export interface ConversationViewer {
  role: string;
  /** Responders' lists sort by waiting-for-reply first; everyone else's by unread first. */
  responder: boolean;
  /** Hide the composer when false. */
  canWrite: boolean;
  unreadCount: number;
  readSeq: number;
}

export interface ConversationParticipant {
  userId: string;
  type: 'user' | (string & {});
  role: string;
  displayName: string | null;
  joinedAt: string;
}

export interface ConversationMessageContent {
  type: 'text' | (string & {});
  text: string;
}

export interface ConversationMessage {
  id: string;
  /** Position in the conversation, starting at 1. */
  seq: number;
  sender: { type: 'user' | (string & {}); userId: string; role: string; displayName: string | null };
  /** `null` once redacted. */
  content: ConversationMessageContent | null;
  createdAt: string;
  redactedAt: string | null;
}

/**
 * A message the signed-in user sent that the API hasn't confirmed yet. It is replaced by the
 * real message once the send succeeds. Retry a `failed` one by sending again with its `idempotencyKey`.
 */
export interface ConversationPendingMessage {
  idempotencyKey: string;
  content: ConversationMessageContent;
  status: 'sending' | 'failed';
}

export interface Conversation {
  id: string;
  status: ConversationStatus;
  topic: string | null;
  tenantId: string | null;
  externalRef: string | null;
  metadata: Record<string, string | number | boolean>;
  initiatedBy: { type: 'user' | (string & {}); userId: string } | null;
  /** The `seq` of the newest message. */
  lastSeq: number;
  lastMessageAt: string | null;
  awaitingReplySince: string | null;
  participantCount: number;
  createdAt: string;
  updatedAt: string;
  viewer: ConversationViewer;
  /** Set on a conversation read with `get`. */
  participants?: ConversationParticipant[];
  /** Set on a conversation read with `list`. */
  lastMessage?: ConversationMessage | null;
}

export interface ConversationsPaging {
  hasMore: boolean;
  cursor: string | null;
}

export interface ConversationList {
  results: Conversation[];
  paging: ConversationsPaging;
}

export interface ConversationMessageList {
  results: ConversationMessage[];
  paging: ConversationsPaging;
}

/**
 * A change to the conversations state courier-js holds. Listeners get one after every REST call,
 * real-time event and catch-up that changes something.
 */
export type ConversationsChange =
  /** A conversation was fetched or changed. */
  | { type: 'conversation'; conversation: Conversation }
  /** The messages held for a conversation changed: confirmed messages by `seq`, then pending sends. */
  | { type: 'messages'; conversationId: string; messages: ConversationMessage[]; pending: ConversationPendingMessage[] }
  /** Someone read a conversation up to `readSeq`. */
  | { type: 'read'; conversationId: string; userId: string; readSeq: number }
  /** The real-time connection opened or closed. While closed, courier-js polls. */
  | { type: 'connection'; connected: boolean }
  /**
   * The JWT expired, so real-time and polling have stopped. Sign in again with a fresh JWT
   * (`Courier.shared.signIn`) and call `conversations.connect()` on the new client.
   */
  | { type: 'token_expired' };
