---
"@trycourier/courier-js": minor
---

Add `client.conversations`, a client for Courier Conversations: list, read, start and reply to conversations, mark them read and get the unread count. After `conversations.connect()` it keeps fetched conversations and messages up to date over the existing Inbox socket, sends optimistically with an idempotency key, polls only while the socket is down, and catches up after a reconnect. The Inbox socket gains `addProductEventListener` and `addConnectionListener` for `{type, data}` events; Inbox behaviour is unchanged.

Conversations also support a `subject` on create, the other participants' `readPositions` on `getConversation` (kept current by read events), and, for staff, `setDone`, `assign` (with an optional expected assignee), team notes through `getNotes` and `addNote`, and `done` and `assignee` list filters, all updated in real time.
