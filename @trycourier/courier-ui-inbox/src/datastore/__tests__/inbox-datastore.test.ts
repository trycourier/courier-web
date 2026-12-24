import { InboxMessage } from "@trycourier/courier-js";
import { CourierInboxDatastore } from "../inbox-datastore";
import { CourierInboxDatasetFilter, CourierInboxFeed, CourierInboxTab } from "../../types/inbox-data-set";
import { CourierInboxDataStoreListener } from "../datastore-listener";

const mockGetMessages = jest.fn();
const mockGetArchivedMessages = jest.fn();
const mockGetUnreadMessageCount = jest.fn();
const mockArchiveRead = jest.fn();
const mockArchiveAll = jest.fn();
const mockReadAll = jest.fn();
const mockArchive = jest.fn();
const mockOpen = jest.fn();
const mockBatchOpen = jest.fn();
const mockRead = jest.fn();
const mockUnread = jest.fn();
const mockAddMessageEventListener = jest.fn();
const mockAddReconnectListener = jest.fn();
const mockConnect = jest.fn();
const mockGetUnreadCounts = jest.fn();

// Create mock CourierInboxSocket with mutable properties
const mockSocket = {
  addMessageEventListener: mockAddMessageEventListener,
  addReconnectListener: mockAddReconnectListener,
  connect: mockConnect,
  isConnecting: false,
  isOpen: false,
};

jest.mock("@trycourier/courier-js", () => ({
  InboxMessageEvent: {
    NewMessage: "message",
    Read: "read",
    Archive: "archive",
    Opened: "opened",
    ArchiveAll: "archive-all",
    ArchiveRead: "archive-read",
    MarkAllRead: "mark-all-read",
  },
  Courier: {
    shared: {
      client: {
        inbox: {
          getMessages: () => mockGetMessages(),
          getArchivedMessages: () => mockGetArchivedMessages(),
          getUnreadMessageCount: () => mockGetUnreadMessageCount(),
          getUnreadCounts: (filters: unknown) => mockGetUnreadCounts(filters),
          archiveRead: (props?: unknown) => mockArchiveRead(props),
          archiveAll: (props?: unknown) => mockArchiveAll(props),
          readAll: (props?: unknown) => mockReadAll(props),
          archive: () => mockArchive(),
          open: () => mockOpen(),
          batchOpen: (ids: string[]) => mockBatchOpen(ids),
          read: () => mockRead(),
          unread: () => mockUnread(),
          get socket() {
            return mockSocket;
          },
        },
        options: {
          logger: {
            error: jest.fn(),
            info: jest.fn(),
            warn: jest.fn(),
          },
          userId: "123",
        },
      },
    },
  },
}));

const getMessage = (options?: { read?: string }): InboxMessage => {
  return {
    messageId: crypto.randomUUID(),
    title: "Test Message",
    body: "Test Body",
    preview: "Test Preview",
    actions: [],
    data: {},
    created: "2021-01-01",
    ...(options?.read && { read: options.read }),
  };
};

const DEFAULT_FEEDS: CourierInboxFeed[] = [
  {
    feedId: 'inbox-feed',
    title: 'Inbox',
    tabs: [{ datasetId: 'inbox', title: 'Inbox', filter: {} }]
  },
  {
    feedId: 'archive-feed',
    title: 'Archive',
    tabs: [{ datasetId: 'archive', title: 'Archive', filter: { archived: true } }]
  }
];

describe("CourierInboxDatastore", () => {

  beforeEach(() => {
    jest.clearAllMocks();

    // Default mock responses for the datastore (no messages in the inbox or archive).
    mockGetMessages.mockResolvedValue({
      data: {
        count: 0,
        unreadCount: 0,
        messages: {
          nodes: [],
        },
      },
    });
    mockGetArchivedMessages.mockResolvedValue({
      data: {
        count: 0,
        unreadCount: 0,
        messages: {
          nodes: [],
        },
      },
    });
    mockGetUnreadMessageCount.mockResolvedValue(0);

    CourierInboxDatastore.shared.registerFeeds(DEFAULT_FEEDS);
  });

  describe('archiveAllMessages', () => {
    it('should archive all messages and call the API', async () => {
      const READ_MESSAGE = getMessage({ read: "2021-01-01" });
      const UNREAD_MESSAGE = getMessage();

      mockGetMessages.mockResolvedValue({
        data: {
          count: 2,
          unreadCount: 1,
          messages: {
            nodes: [READ_MESSAGE, UNREAD_MESSAGE],
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(1);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      expect(datastore.getDatasetById('inbox')?.unreadCount).toBe(1);

      await datastore.archiveAllMessages();

      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(0);
      expect(datastore.getDatasetById('archive')?.messages.length).toBe(2);
      expect(datastore.getDatasetById('inbox')?.unreadCount).toBe(0);
      expect(datastore.getDatasetById('archive')?.unreadCount).toBe(1);
      expect(mockArchiveAll).toHaveBeenCalled();
    });

    it('should archive all messages and not call the API', async () => {
      const READ_MESSAGE = getMessage({ read: "2021-01-01" });
      const UNREAD_MESSAGE = getMessage();

      mockGetMessages.mockResolvedValue({
        data: {
          count: 2,
          unreadCount: 1,
          messages: {
            nodes: [READ_MESSAGE, UNREAD_MESSAGE],
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(1);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      await datastore.archiveAllMessages();

      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(0);
      expect(datastore.getDatasetById('archive')?.messages.length).toBe(2);
    });
  });

  describe("archiveReadMessages", () => {
    it("should archive all read messages", async () => {
      const READ_MESSAGE = getMessage({ read: "2021-01-01" });
      const UNREAD_MESSAGE = getMessage();

      // inbox messages response
      mockGetMessages.mockResolvedValueOnce({
        data: {
          count: 2,
          unreadCount: 1,
          messages: {
            nodes: [READ_MESSAGE, UNREAD_MESSAGE],
          },
        },
      })
        // archive messages response
        .mockResolvedValueOnce({
          data: {
            count: 0,
            unreadCount: 0,
            messages: {
              nodes: [],
            },
          },
        })
      mockGetUnreadMessageCount.mockResolvedValue(1);

      // Load the inbox and archive feeds in the order the responses are mocked
      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false, datasetIds: ['inbox'] });
      await datastore.load({ canUseCache: false, datasetIds: ['archive'] });

      await datastore.archiveReadMessages();

      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(1);
      expect(datastore.getDatasetById('archive')?.messages.length).toBe(1);
      expect(datastore.getDatasetById('inbox')?.messages[0]).toEqual(UNREAD_MESSAGE);
      expect(datastore.getDatasetById('archive')?.messages[0]).toMatchObject({ ...READ_MESSAGE, archived: expect.any(String) });
    });

    it("should archive multiple read messages", async () => {
      const READ_MESSAGE_1 = getMessage({ read: "2021-01-01" });
      const READ_MESSAGE_2 = getMessage({ read: "2021-01-01" });

      mockGetMessages.mockResolvedValue({
        data: {
          count: 2,
          unreadCount: 0,
          messages: {
            nodes: [READ_MESSAGE_1, READ_MESSAGE_2],
          },
        },
      });

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      await datastore.archiveReadMessages();

      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(0);
      expect(datastore.getDatasetById('archive')?.messages.length).toBe(2);
    });
  });

  describe("bulk actions in one tab", () => {
    const datastore = CourierInboxDatastore.shared;
    const message = (messageId: string, options: Partial<InboxMessage> = {}): InboxMessage => ({
      ...getMessage(), messageId, ...options,
    });
    const tab = (datasetId: string, filter: CourierInboxDatasetFilter): CourierInboxTab => ({ datasetId, title: datasetId, filter });
    const unreadCount = (id: string) => datastore.getDatasetById(id)?.unreadCount;
    const ids = (id: string) => datastore.getDatasetById(id)?.messages.map(({ messageId }) => messageId).sort();
    const unreadIds = (id: string) =>
      datastore.getDatasetById(id)?.messages.filter(({ read }) => !read).map(({ messageId }) => messageId).sort();

    /** Each tab holds the messages that match it, plus unread ones on pages that aren't loaded. */
    const setUp = (messages: InboxMessage[], unloadedUnread: Record<string, number> = {}) => {
      datastore.registerFeeds([{
        feedId: 'feed',
        title: 'Feed',
        tabs: [
          tab('all', {}),
          tab('unread', { status: 'unread' }),
          tab('mentions', { tags: ['mention'] }),
          tab('billing', { tags: ['billing'] }),
          tab('archive', { archived: true }),
        ],
      }]);
      for (const each of messages) {
        datastore.addMessage(each);
      }
      for (const dataset of (datastore as any)._datasets.values()) {
        const { id } = dataset.toInboxDataset();
        dataset.setUnreadCount(dataset.totalUnreadCount + (unloadedUnread[id] ?? 0));
      }
    };

    const receive = (envelope: Record<string, unknown>) => (datastore as any).handleMessageEvent(envelope);

    beforeEach(() => {
      jest.useFakeTimers();
      mockGetUnreadCounts.mockResolvedValue({});
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    const MENTION = message('mention', { tags: ['mention'], accountId: 'acme' });
    const BILLING = message('billing', { tags: ['billing'], accountId: 'globex' });
    const PLAIN = message('plain');
    const READ_MENTION = message('read-mention', { tags: ['mention'], read: '2021-01-02' });
    const READ_PLAIN = message('read-plain', { read: '2021-01-02' });
    const ARCHIVED = message('archived', { archived: '2021-01-02' });

    it("marks only the tab's messages read", async () => {
      setUp([MENTION, BILLING, PLAIN, ARCHIVED]);

      await datastore.readAllMessages({ datasetId: 'mentions' });

      expect(unreadIds('all')).toEqual(['billing', 'plain']);
      expect(unreadIds('archive')).toEqual(['archived']);
      expect(mockReadAll).toHaveBeenCalledWith({
        filter: { tags: ['mention'], archived: false, status: undefined, from: undefined },
      });
    });

    it("takes the tab's unread messages that aren't loaded out of the tabs that include them", async () => {
      setUp([MENTION, BILLING, PLAIN], { all: 10, unread: 10, mentions: 4, billing: 3 });

      await datastore.readAllMessages({ datasetId: 'mentions' });

      expect(unreadCount('mentions')).toBe(0);
      expect(unreadCount('all')).toBe(8); // billing, plain and the 6 unloaded ones without the tag
      expect(unreadCount('unread')).toBe(8);
      expect(unreadCount('billing')).toBe(4);
    });

    it("clears the tabs inside the one that's marked read, but not the archive", async () => {
      setUp([MENTION, ARCHIVED], { all: 10, mentions: 4, archive: 2 });

      await datastore.readAllMessages({ datasetId: 'all' });

      expect(['all', 'unread', 'mentions', 'archive'].map(unreadCount)).toEqual([0, 0, 0, 3]);
    });

    it("archives only the tab's messages", async () => {
      setUp([MENTION, BILLING, PLAIN, READ_MENTION]);

      await datastore.archiveAllMessages({ datasetId: 'mentions' });

      expect(ids('all')).toEqual(['billing', 'plain']);
      expect(ids('archive')).toEqual(['mention', 'read-mention']);
      expect(unreadCount('all')).toBe(2);
    });

    it("leaves the inbox alone when Archive All is chosen in the archive", async () => {
      setUp([MENTION, PLAIN, ARCHIVED], { all: 5 });

      await datastore.archiveAllMessages({ datasetId: 'archive' });

      expect(ids('all')).toEqual(['mention', 'plain']);
      expect(ids('archive')).toEqual(['archived']);
      expect(unreadCount('all')).toBe(7);
      expect(mockArchiveAll).toHaveBeenCalledWith({ filter: expect.objectContaining({ archived: true }) });
    });

    it("archives the tab's read messages", async () => {
      setUp([MENTION, READ_MENTION, READ_PLAIN]);

      await datastore.archiveReadMessages({ datasetId: 'mentions' });

      expect(ids('all')).toEqual(['mention', 'read-plain']);
      expect(ids('archive')).toEqual(['read-mention']);
    });

    it("archives read messages from a tab that only lists unread ones", async () => {
      setUp([PLAIN, READ_PLAIN], { unread: 3 });

      await datastore.archiveReadMessages({ datasetId: 'unread' });

      expect(ids('all')).toEqual(['plain']);
      expect(unreadCount('unread')).toBe(4);
      expect(mockArchiveRead).toHaveBeenCalledWith({ filter: { tags: undefined, archived: false, status: undefined, from: undefined } });
    });

    it("puts everything back if the request fails", async () => {
      setUp([MENTION, PLAIN], { all: 5, mentions: 2 });
      mockReadAll.mockRejectedValueOnce(new Error('offline'));

      await datastore.readAllMessages({ datasetId: 'mentions' });

      expect(unreadIds('all')).toEqual(['mention', 'plain']);
      expect(['all', 'mentions'].map(unreadCount)).toEqual([7, 3]);
    });

    it("still covers every tab without a dataset ID", async () => {
      setUp([MENTION, PLAIN, ARCHIVED], { all: 5, archive: 2 });

      await datastore.readAllMessages();

      expect(['all', 'unread', 'mentions', 'archive'].map(unreadCount)).toEqual([0, 0, 0, 0]);
      expect(unreadIds('archive')).toEqual([]);
      expect(mockReadAll).toHaveBeenCalledWith({ filter: undefined });
    });

    it("rejects a dataset it doesn't have, rather than covering every tab", async () => {
      setUp([PLAIN]);

      await expect(datastore.archiveAllMessages({ datasetId: 'typo' })).rejects.toThrow('typo');
      expect(ids('all')).toEqual(['plain']);
      expect(mockArchiveAll).not.toHaveBeenCalled();
    });

    it("asks the server for the count of a tab that may share some of the messages", async () => {
      setUp([MENTION], { all: 10, mentions: 4, billing: 3 });
      mockGetUnreadCounts.mockResolvedValue({ billing: 1 });

      await datastore.readAllMessages({ datasetId: 'mentions' });
      expect(mockGetUnreadCounts).not.toHaveBeenCalled();
      await jest.advanceTimersByTimeAsync(3_000);

      expect(mockGetUnreadCounts).toHaveBeenCalledTimes(1);
      expect(Object.keys(mockGetUnreadCounts.mock.calls[0][0])).toEqual(['billing']);
      expect(['all', 'mentions', 'billing'].map(unreadCount)).toEqual([6, 0, 1]);
    });

    it("doesn't ask the server when it can tell", async () => {
      setUp([MENTION, PLAIN], { all: 10, unread: 10 });

      await datastore.readAllMessages({ datasetId: 'all' });
      await jest.advanceTimersByTimeAsync(10_000);

      expect(mockGetUnreadCounts).not.toHaveBeenCalled();
    });

    it("doesn't mistake the count of a tab of read messages for unread ones", async () => {
      datastore.registerFeeds([{
        feedId: 'feed',
        title: 'Feed',
        tabs: [tab('all', {}), tab('mentions', { tags: ['mention'] }), tab('read', { tags: ['mention'], status: 'read' })],
      }]);
      const datasets = (datastore as any)._datasets;
      const setCounts = (all: number, mentions: number, read: number) => {
        datasets.get('all').setUnreadCount(all);
        datasets.get('mentions').setUnreadCount(mentions);
        datasets.get('read').setUnreadCount(read);
      };

      setCounts(35, 5, 50);
      await datastore.readAllMessages({ datasetId: 'mentions' });
      expect(['all', 'mentions'].map(unreadCount)).toEqual([30, 0]);

      setCounts(35, 5, 50);
      await datastore.archiveAllMessages({ datasetId: 'read' });
      expect(['all', 'mentions', 'read'].map(unreadCount)).toEqual([35, 5, 0]);
    });

    it("never reports a count below zero", async () => {
      setUp([], { mentions: 5 }); // "all" hasn't loaded
      const onUnreadCountChange = jest.fn();
      const listener = new CourierInboxDataStoreListener({ onUnreadCountChange });
      datastore.addDataStoreListener(listener);

      await datastore.readAllMessages({ datasetId: 'mentions' });

      datastore.removeDataStoreListener(listener);
      expect(onUnreadCountChange).toHaveBeenCalledWith(0, 'all');
      expect(onUnreadCountChange).not.toHaveBeenCalledWith(-5, 'all');
    });

    it("applies another client's action to one tenant when it lists several", async () => {
      setUp([MENTION, BILLING, PLAIN], { all: 10 });
      mockGetUnreadCounts.mockResolvedValue({ all: 7 });

      receive({ event: 'archive-all', accountId: 'acme' });
      expect(ids('all')).toEqual(['billing', 'plain']);

      await jest.advanceTimersByTimeAsync(3_000);
      expect(unreadCount('all')).toBe(7); // only the server knows how many of the unloaded 10 were acme's
    });

    it("applies an action without a filter to everything, as servers before this sent it", () => {
      setUp([MENTION, BILLING, PLAIN], { all: 10 });

      receive({ event: 'archive-all' });

      expect(ids('all')).toEqual([]);
      expect(unreadCount('all')).toBe(0);
    });
  });

  describe("openMessage", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      mockBatchOpen.mockResolvedValue(undefined);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should optimistically open a message and not change the unread count", async () => {
      const UNREAD_MESSAGE = getMessage();

      mockGetMessages.mockResolvedValue({
        data: {
          count: 1,
          unreadCount: 1,
          messages: {
            nodes: [UNREAD_MESSAGE],
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(1);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      datastore.openMessage({ message: UNREAD_MESSAGE });

      // Optimistic update is immediate
      expect(datastore.getDatasetById('inbox')?.messages).toHaveLength(1);
      expect(datastore.getDatasetById('inbox')?.messages[0].opened).toBeDefined();
      expect(datastore.totalUnreadCount).toBe(1);

      // Server call happens after the batch timer
      expect(mockBatchOpen).not.toHaveBeenCalled();
      jest.advanceTimersByTime(100);
      await Promise.resolve();
      expect(mockBatchOpen).toHaveBeenCalledWith([UNREAD_MESSAGE.messageId]);
    });

    it("should not change message when already opened", async () => {
      const UNREAD_MESSAGE = getMessage();

      const openedTimestamp = "2021-01-01T00:00:00Z"
      const openedMessage = { ...UNREAD_MESSAGE, opened: openedTimestamp };

      mockGetMessages.mockResolvedValue({
        data: {
          count: 1,
          unreadCount: 1,
          messages: {
            nodes: [openedMessage],
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(1);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      datastore.openMessage({ message: openedMessage });

      expect(datastore.getDatasetById('inbox')?.messages).toHaveLength(1);
      expect(datastore.getDatasetById('inbox')?.messages[0].opened).toBe("2021-01-01T00:00:00Z");

      // No server call should be scheduled
      jest.advanceTimersByTime(100);
      await Promise.resolve();
      expect(mockBatchOpen).not.toHaveBeenCalled();
    });

    it("should batch multiple opens within the time window", async () => {
      const MSG_1 = getMessage();
      const MSG_2 = getMessage();
      const MSG_3 = getMessage();

      mockGetMessages.mockResolvedValue({
        data: {
          count: 3,
          unreadCount: 3,
          messages: {
            nodes: [MSG_1, MSG_2, MSG_3],
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(3);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      datastore.openMessage({ message: MSG_1 });
      datastore.openMessage({ message: MSG_2 });
      datastore.openMessage({ message: MSG_3 });

      // All three are optimistically opened
      const messages = datastore.getDatasetById('inbox')?.messages ?? [];
      expect(messages).toHaveLength(3);
      expect(messages.every(m => m.opened)).toBe(true);

      // Single batched server call after the timer
      expect(mockBatchOpen).not.toHaveBeenCalled();
      jest.advanceTimersByTime(100);
      await Promise.resolve();
      expect(mockBatchOpen).toHaveBeenCalledTimes(1);
      expect(mockBatchOpen).toHaveBeenCalledWith(
        expect.arrayContaining([MSG_1.messageId, MSG_2.messageId, MSG_3.messageId])
      );
    });

    it("should flush separately when opens arrive after the batch window", async () => {
      const MSG_1 = getMessage();
      const MSG_2 = getMessage();

      mockGetMessages.mockResolvedValue({
        data: {
          count: 2,
          unreadCount: 2,
          messages: {
            nodes: [MSG_1, MSG_2],
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(2);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      // First open
      datastore.openMessage({ message: MSG_1 });
      jest.advanceTimersByTime(100);
      await Promise.resolve();
      expect(mockBatchOpen).toHaveBeenCalledTimes(1);
      expect(mockBatchOpen).toHaveBeenCalledWith([MSG_1.messageId]);

      // Second open after the first batch flushed
      datastore.openMessage({ message: MSG_2 });
      jest.advanceTimersByTime(100);
      await Promise.resolve();
      expect(mockBatchOpen).toHaveBeenCalledTimes(2);
      expect(mockBatchOpen).toHaveBeenLastCalledWith([MSG_2.messageId]);
    });

    it("should split large batches into chunks of 50", async () => {
      const messages: InboxMessage[] = [];
      for (let i = 0; i < 120; i++) {
        messages.push(getMessage());
      }

      mockGetMessages.mockResolvedValue({
        data: {
          count: messages.length,
          unreadCount: messages.length,
          messages: {
            nodes: messages,
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(messages.length);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      for (const msg of messages) {
        datastore.openMessage({ message: msg });
      }

      jest.advanceTimersByTime(100);
      await Promise.resolve();

      // 120 messages should produce 3 chunks: 50 + 50 + 20
      expect(mockBatchOpen).toHaveBeenCalledTimes(3);
      expect(mockBatchOpen.mock.calls[0][0]).toHaveLength(50);
      expect(mockBatchOpen.mock.calls[1][0]).toHaveLength(50);
      expect(mockBatchOpen.mock.calls[2][0]).toHaveLength(20);

      // No single call should ever exceed 50
      for (const call of mockBatchOpen.mock.calls) {
        expect(call[0].length).toBeLessThanOrEqual(50);
      }
    });

    it("should chunk when batch is just over the limit", async () => {
      const messages: InboxMessage[] = [];
      for (let i = 0; i < 51; i++) {
        messages.push(getMessage());
      }

      mockGetMessages.mockResolvedValue({
        data: {
          count: messages.length,
          unreadCount: messages.length,
          messages: {
            nodes: messages,
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(messages.length);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      for (const msg of messages) {
        datastore.openMessage({ message: msg });
      }

      jest.advanceTimersByTime(100);
      await Promise.resolve();

      // 51 messages should produce 2 chunks: 50 + 1
      expect(mockBatchOpen).toHaveBeenCalledTimes(2);
      expect(mockBatchOpen.mock.calls[0][0]).toHaveLength(50);
      expect(mockBatchOpen.mock.calls[1][0]).toHaveLength(1);
    });

    it("should not chunk when batch is within the limit", async () => {
      const messages: InboxMessage[] = [];
      for (let i = 0; i < 50; i++) {
        messages.push(getMessage());
      }

      mockGetMessages.mockResolvedValue({
        data: {
          count: messages.length,
          unreadCount: messages.length,
          messages: {
            nodes: messages,
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(messages.length);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      for (const msg of messages) {
        datastore.openMessage({ message: msg });
      }

      jest.advanceTimersByTime(100);
      await Promise.resolve();

      expect(mockBatchOpen).toHaveBeenCalledTimes(1);
      expect(mockBatchOpen.mock.calls[0][0]).toHaveLength(50);
    });

    it("should notify error listeners on batch flush failure", async () => {
      const UNREAD_MESSAGE = getMessage();

      mockGetMessages.mockResolvedValue({
        data: {
          count: 1,
          unreadCount: 1,
          messages: {
            nodes: [UNREAD_MESSAGE],
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(1);
      mockBatchOpen.mockRejectedValue(new Error("Network error"));

      const onErrorMock = jest.fn();
      const datastore = CourierInboxDatastore.shared;
      const listener = new CourierInboxDataStoreListener({
        onError: onErrorMock,
      });
      datastore.addDataStoreListener(listener);

      await datastore.load({ canUseCache: false });

      datastore.openMessage({ message: UNREAD_MESSAGE });

      // Optimistic update is still applied
      expect(datastore.getDatasetById('inbox')?.messages[0].opened).toBeDefined();

      // Flush the batch and allow the rejection to propagate through Promise.all
      jest.advanceTimersByTime(100);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();

      expect(onErrorMock).toHaveBeenCalledTimes(1);
      expect(onErrorMock).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe("readMessage", () => {
    it("should mark a message read and decrement unread count", async () => {
      const UNREAD_MESSAGE = getMessage();

      mockGetMessages.mockResolvedValue({
        data: {
          count: 1,
          unreadCount: 1,
          messages: {
            nodes: [UNREAD_MESSAGE],
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(1);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });
      expect(datastore.getDatasetById('inbox')?.unreadCount).toBe(1);

      await datastore.readMessage({ message: UNREAD_MESSAGE });

      expect(datastore.getDatasetById('inbox')?.messages).toHaveLength(1);
      expect(datastore.getDatasetById('inbox')?.messages[0].read).toBeDefined();
      expect(datastore.getDatasetById('inbox')?.unreadCount).toBe(0);
    });
  });

  describe("totalUnreadCount", () => {
    const tab = (datasetId: string, filter: CourierInboxDatasetFilter) => ({ datasetId, title: datasetId, filter });

    /** Registers the tabs and gives each the unread count the server would report. */
    const setTabs = (tabs: [CourierInboxTab, number][]) => {
      const datastore = CourierInboxDatastore.shared;
      datastore.registerFeeds([{ feedId: 'feed', title: 'Feed', tabs: tabs.map(([tab]) => tab) }]);
      for (const [{ datasetId }, count] of tabs) {
        datastore['_datasets'].get(datasetId)!.setUnreadCount(count);
      }
      return datastore;
    };

    it.each<[string, [CourierInboxTab, number][], number]>([
      ["leaves out archived messages", [[tab('all', {}), 3], [tab('archive', { archived: true }), 2]], 3],
      ["is zero with only an archive tab", [[tab('archive', { archived: true }), 2]], 0],
      ["counts a tagged tab's messages once beside All", [[tab('mentions', { tags: ['mention'] }), 1], [tab('all', {}), 3]], 3],
      ["counts an Unread tab's messages once beside All", [[tab('all', {}), 3], [tab('unread', { status: 'unread' }), 3]], 3],
      ["leaves out a Read tab", [[tab('unread', { status: 'unread' }), 3], [tab('read', { status: 'read' }), 3]], 3],
      ["counts two tabs with the same filter once", [[tab('a', { tags: ['x'] }), 2], [tab('b', { tags: ['x'] }), 2]], 2],
      ["counts a narrower tag tab once", [[tab('one', { tags: ['x'] }), 1], [tab('two', { tags: ['x', 'y'] }), 4]], 4],
      ["counts a more recent window once", [[tab('week', { from: '2026-01-07' }), 1], [tab('month', { from: '2026-01-01' }), 4]], 4],
      ["shows a tab's count when the one that includes it didn't load", [[tab('all', {}), 0], [tab('mentions', { tags: ['mention'] }), 4]], 4],
      ["shows the highest count when the tab that includes both didn't load", [[tab('all', {}), 0], [tab('x', { tags: ['x'] }), 2], [tab('y', { tags: ['y'] }), 3]], 3],
      ["adds up tabs that don't overlap", [[tab('x', { tags: ['x'] }), 2], [tab('y', { tags: ['y'] }), 3]], 5],
    ])("%s", (_, tabs, expected) => {
      expect(setTabs(tabs).totalUnreadCount).toBe(expected);
    });

    it("counts a message with two tabs' tags once, as it arrives and as it's read", async () => {
      const datastore = setTabs([[tab('x', { tags: ['x'] }), 0], [tab('y', { tags: ['y'] }), 0]]);
      const both = { ...getMessage(), tags: ['x', 'y'] };

      datastore.addMessage({ ...getMessage(), tags: ['y'] });
      datastore.addMessage(both);
      expect(datastore.totalUnreadCount).toBe(2);

      await datastore.readMessage({ message: both });
      expect(datastore.totalUnreadCount).toBe(1);
    });

    it("isn't lowered by a tab whose count hasn't loaded", () => {
      const datastore = setTabs([[tab('x', { tags: ['x'] }), 0], [tab('y', { tags: ['y'] }), 0]]);
      datastore.addMessage({ ...getMessage(), tags: ['x', 'y'] });
      datastore['_datasets'].get('y')!.setUnreadCount(0);

      expect(datastore.totalUnreadCount).toBe(1);
    });

    it("reports the same total to listeners", () => {
      const onTotalUnreadCountChange = jest.fn();
      const datastore = setTabs([[tab('all', {}), 0], [tab('mentions', { tags: ['mention'] }), 0]]);
      const listener = new CourierInboxDataStoreListener({ onTotalUnreadCountChange });
      datastore.addDataStoreListener(listener);

      datastore.addMessage({ ...getMessage(), tags: ['mention'] });
      datastore.removeDataStoreListener(listener);

      expect(onTotalUnreadCountChange).toHaveBeenLastCalledWith(1);
    });
  });

  describe("unreadMessage", () => {
    it("should remove the read property and increment unread count", async () => {
      const READ_MESSAGE = getMessage({ read: "2021-01-01" });

      mockGetMessages.mockResolvedValue({
        data: {
          count: 1,
          unreadCount: 0,
          messages: {
            nodes: [READ_MESSAGE],
          },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(0);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });
      expect(datastore.totalUnreadCount).toBe(0);

      await datastore.unreadMessage({ message: READ_MESSAGE });

      expect(datastore.getDatasetById('inbox')?.messages).toHaveLength(1);
      expect(datastore.getDatasetById('inbox')?.messages[0].read).toBeUndefined();
      expect(datastore.totalUnreadCount).toBe(1);
    });
  });

  describe("listenForUpdates", () => {
    beforeEach(() => {
      // Reset socket state and mocks
      mockSocket.isConnecting = false;
      mockSocket.isOpen = false;
      mockAddMessageEventListener.mockClear();
      mockConnect.mockClear();
      mockAddMessageEventListener.mockReturnValue(jest.fn());
    });

    it("should add a message event listener to the socket", async () => {
      const datastore = CourierInboxDatastore.shared;
      await datastore.listenForUpdates();

      expect(mockAddMessageEventListener).toHaveBeenCalledTimes(1);
      expect(mockAddMessageEventListener).toHaveBeenCalledWith(expect.any(Function));
    });

    it("should not add duplicate listeners when called multiple times", async () => {
      const mockRemoveListener = jest.fn();
      mockAddMessageEventListener.mockReturnValue(mockRemoveListener);

      const datastore = CourierInboxDatastore.shared;

      // First call
      await datastore.listenForUpdates();
      expect(mockAddMessageEventListener).toHaveBeenCalledTimes(1);
      expect(mockRemoveListener).not.toHaveBeenCalled();

      // Second call - should remove old listener first
      await datastore.listenForUpdates();
      expect(mockRemoveListener).toHaveBeenCalledTimes(1);
      expect(mockAddMessageEventListener).toHaveBeenCalledTimes(2);

      // Third call - should remove previous listener
      await datastore.listenForUpdates();
      expect(mockRemoveListener).toHaveBeenCalledTimes(2);
      expect(mockAddMessageEventListener).toHaveBeenCalledTimes(3);
    });

    it("should not connect if socket is already connecting", async () => {
      mockSocket.isConnecting = true;
      mockSocket.isOpen = false;

      const datastore = CourierInboxDatastore.shared;
      await datastore.listenForUpdates();

      expect(mockAddMessageEventListener).toHaveBeenCalled();
      expect(mockConnect).not.toHaveBeenCalled();
    });

    it("should not connect if socket is already open", async () => {
      mockSocket.isConnecting = false;
      mockSocket.isOpen = true;

      const datastore = CourierInboxDatastore.shared;
      await datastore.listenForUpdates();

      expect(mockAddMessageEventListener).toHaveBeenCalled();
      expect(mockConnect).not.toHaveBeenCalled();
    });

    it("should connect the socket if not already connecting or open", async () => {
      mockSocket.isConnecting = false;
      mockSocket.isOpen = false;

      const datastore = CourierInboxDatastore.shared;
      await datastore.listenForUpdates();

      expect(mockAddMessageEventListener).toHaveBeenCalled();
      expect(mockConnect).toHaveBeenCalled();
    });
  });

  describe("catching up after a reconnect", () => {
    const page = (nodes: InboxMessage[], options?: { unreadCount?: number, nextCursor?: string }) => ({
      data: {
        count: nodes.length,
        unreadCount: options?.unreadCount ?? nodes.filter(message => !message.read).length,
        messages: {
          nodes,
          pageInfo: { hasNextPage: !!options?.nextCursor, startCursor: options?.nextCursor ?? null },
        },
      },
    });

    const inboxIds = () =>
      CourierInboxDatastore.shared.getDatasetById('inbox')!.messages.map(message => message.messageId);

    /** Loads only the inbox tab and returns functions that act as the socket. */
    const loadInbox = async (response: ReturnType<typeof page>) => {
      const datastore = CourierInboxDatastore.shared;
      mockGetMessages.mockResolvedValueOnce(response);
      await datastore.load({ canUseCache: false, datasetIds: ['inbox'] });
      await datastore.listenForUpdates();

      const reconnect: () => Promise<void> = mockAddReconnectListener.mock.calls[0][0];
      const receive: (envelope: unknown) => void = mockAddMessageEventListener.mock.calls[0][0];
      return { datastore, reconnect, receive };
    };

    /** Longer than the datastore waits for the server to include a change. */
    const SETTLE_MS = 5_000;

    afterEach(() => {
      jest.useRealTimers();
    });

    beforeEach(() => {
      // A new datastore, since the shared one holds times from before the clock was faked.
      jest.useFakeTimers();
      (CourierInboxDatastore as unknown as { instance?: CourierInboxDatastore }).instance = undefined;
      CourierInboxDatastore.shared.registerFeeds(DEFAULT_FEEDS);
      mockAddReconnectListener.mockReset().mockReturnValue(jest.fn());
      mockAddMessageEventListener.mockReset().mockReturnValue(jest.fn());
      mockGetUnreadCounts.mockReset().mockResolvedValue({ archive: 4 });
    });

    it("should show messages missed while disconnected, and update tabs that haven't loaded", async () => {
      const [first, missed] = [getMessage(), getMessage()];
      const { datastore, reconnect } = await loadInbox(page([first]));

      mockGetMessages.mockResolvedValueOnce(page([missed, first]));
      await reconnect();

      expect(inboxIds()).toEqual([missed.messageId, first.messageId]);
      expect(datastore.getDatasetById('inbox')!.unreadCount).toBe(2);
      expect(Object.keys(mockGetUnreadCounts.mock.calls[0][0])).toEqual(['archive']);
      expect(datastore.getDatasetById('archive')!.unreadCount).toBe(4);
    });

    it("should keep the pages the reader has scrolled through", async () => {
      const [first, second, older, missed] = [getMessage(), getMessage(), getMessage(), getMessage()];
      const { datastore, reconnect } = await loadInbox(page([first, second], { nextCursor: 'page-2' }));
      mockGetMessages.mockResolvedValueOnce(page([older], { nextCursor: 'page-3' }));
      await datastore.fetchNextPageOfMessages({ datasetId: 'inbox' });

      mockGetMessages.mockResolvedValueOnce(page([missed, first], { nextCursor: 'new-page-2' }));
      await reconnect();

      expect(inboxIds()).toEqual([missed, first, second, older].map(message => message.messageId));
      expect(datastore.getDatasetById('inbox')!.paginationCursor).toBe('page-3');
    });

    it("should start the list over when more than a page was missed", async () => {
      const [old, newest, newer] = [getMessage(), getMessage(), getMessage()];
      const { datastore, reconnect } = await loadInbox(page([old]));

      mockGetMessages.mockResolvedValueOnce(page([newest, newer], { nextCursor: 'after-newer' }));
      await reconnect();

      expect(inboxIds()).toEqual([newest.messageId, newer.messageId]);
      expect(datastore.getDatasetById('inbox')!.paginationCursor).toBe('after-newer');
    });

    /**
     * Reconnects, runs `meanwhile` before the refetch responds with `stale`, then lets the changes
     * settle. The refetch that follows gets `fresh`.
     */
    const reconnectWhile = async (
      reconnect: () => Promise<void>,
      { stale, fresh, meanwhile }: { stale: unknown, fresh: unknown, meanwhile: () => unknown },
    ) => {
      let respond: (response: unknown) => void = () => { };
      mockGetMessages.mockReturnValueOnce(new Promise(resolve => { respond = resolve; }));
      const refreshed = reconnect();
      await jest.advanceTimersByTimeAsync(0);
      await meanwhile();
      mockGetMessages.mockResolvedValueOnce(fresh);
      respond(stale);
      await jest.advanceTimersByTimeAsync(SETTLE_MS);
      await refreshed;
    };

    it("should show every missed message when one arrives in realtime during the refetch", async () => {
      const [old, live, missedLater, missedEarlier] = [getMessage(), getMessage(), getMessage(), getMessage()];
      const { datastore, reconnect, receive } = await loadInbox(page([old], { nextCursor: 'after-old' }));

      // The live message is on the page, but that doesn't mean the page leads up to the old list.
      const withLive = page([live, missedLater], { unreadCount: 4, nextCursor: 'after-missed-later' });
      await reconnectWhile(reconnect, {
        stale: withLive,
        fresh: withLive,
        meanwhile: () => receive({ event: 'message', messageId: live.messageId, data: live }),
      });
      expect(inboxIds()).toEqual([live, missedLater].map(message => message.messageId));

      mockGetMessages.mockResolvedValueOnce(page([missedEarlier, old]));
      await datastore.fetchNextPageOfMessages({ datasetId: 'inbox' });
      expect(inboxIds()).toEqual([live, missedLater, missedEarlier, old].map(message => message.messageId));
      expect(datastore.getDatasetById('inbox')!.unreadCount).toBe(4);
    });

    it("should keep a realtime message on screen while waiting for a response that has it", async () => {
      const [first, live] = [getMessage(), getMessage()];
      const { datastore, reconnect, receive } = await loadInbox(page([first]));

      await reconnectWhile(reconnect, {
        stale: page([first]),
        fresh: page([live, first]),
        meanwhile: () => {
          receive({ event: 'message', messageId: live.messageId, data: live });
          expect(inboxIds()).toEqual([live.messageId, first.messageId]);
        },
      });

      expect(inboxIds()).toEqual([live.messageId, first.messageId]);
      expect(datastore.getDatasetById('inbox')!.unreadCount).toBe(2);
    });

    it("should show a message once when its event arrives after the response that has it", async () => {
      const [first, live] = [getMessage(), getMessage()];
      const { datastore, reconnect, receive } = await loadInbox(page([first]));

      mockGetMessages.mockResolvedValueOnce(page([live, first]));
      await reconnect();
      receive({ event: 'message', messageId: live.messageId, data: live });

      expect(inboxIds()).toEqual([live.messageId, first.messageId]);
      expect(datastore.getDatasetById('inbox')!.unreadCount).toBe(2);
    });

    it("should load the next page after the refetch when the reader scrolls during it", async () => {
      const [first, second, third] = [getMessage(), getMessage(), getMessage()];
      const response = page([first, second], { unreadCount: 3, nextCursor: 'page-2' });
      const { datastore, reconnect } = await loadInbox(response);

      let respond: (response: unknown) => void = () => { };
      mockGetMessages.mockReturnValueOnce(new Promise(resolve => { respond = resolve; }));
      const refreshed = reconnect();
      await jest.advanceTimersByTimeAsync(0);
      const nextPage = datastore.fetchNextPageOfMessages({ datasetId: 'inbox' });
      mockGetMessages.mockResolvedValueOnce(page([third]));
      respond(response);
      await refreshed;
      await nextPage;

      expect(inboxIds()).toEqual([first, second, third].map(message => message.messageId));
      expect(datastore.getDatasetById('inbox')!.unreadCount).toBe(3);
    });

    it("should keep a read and an archive made while the refetch was running", async () => {
      const [read, archived, other] = [getMessage(), getMessage(), getMessage()];
      const stale = page([read, archived, other]);
      const { datastore, reconnect } = await loadInbox(stale);

      await reconnectWhile(reconnect, {
        stale,
        fresh: page([{ ...read, read: "2026-01-01T00:00:00Z" }, other]),
        meanwhile: async () => {
          await datastore.readMessage({ message: read });
          await datastore.archiveMessage({ message: archived });
          expect(inboxIds()).toEqual([read.messageId, other.messageId]);
        },
      });

      const inbox = datastore.getDatasetById('inbox')!;
      expect(inboxIds()).toEqual([read.messageId, other.messageId]);
      expect(inbox.messages[0].read).toBeDefined();
      expect(inbox.unreadCount).toBe(1);
    });

    it("should wait for an archive that was still being sent when the socket reopened", async () => {
      const [archived, other, missed] = [getMessage(), getMessage(), getMessage()];
      const { datastore, reconnect } = await loadInbox(page([archived, other]));
      mockGetMessages.mockClear();

      let finishArchive: () => void = () => { };
      mockArchive.mockReturnValueOnce(new Promise<void>(resolve => { finishArchive = resolve; }));
      const archiving = datastore.archiveMessage({ message: archived });
      const refreshed = reconnect();
      await jest.advanceTimersByTimeAsync(SETTLE_MS * 3);
      expect(mockGetMessages).not.toHaveBeenCalled();

      finishArchive();
      await archiving;
      mockGetMessages.mockResolvedValueOnce(page([missed, other]));
      await jest.advanceTimersByTimeAsync(SETTLE_MS * 2);
      await refreshed;

      expect(inboxIds()).toEqual([missed.messageId, other.messageId]);
      expect(datastore.getDatasetById('inbox')!.unreadCount).toBe(2);
    });

    it("should leave no unread count behind when everything is marked read during the refetch", async () => {
      const [first, second] = [getMessage(), getMessage()];
      const stale = page([first, second], { unreadCount: 30, nextCursor: 'page-2' });
      const { datastore, reconnect } = await loadInbox(stale);
      mockGetUnreadCounts.mockResolvedValue({ archive: 0 });

      const read = "2026-01-01T00:00:00Z";
      await reconnectWhile(reconnect, {
        stale,
        fresh: page([{ ...first, read }, { ...second, read }], { unreadCount: 0, nextCursor: 'page-2' }),
        meanwhile: () => datastore.readAllMessages(),
      });

      expect(datastore.totalUnreadCount).toBe(0);
    });

    it("should not wait for opens, and keep them", async () => {
      const [first, missed] = [getMessage(), getMessage()];
      const { datastore, reconnect } = await loadInbox(page([first]));

      datastore.openMessage({ message: first });
      mockGetMessages.mockResolvedValueOnce(page([missed, first]));
      await reconnect();

      expect(inboxIds()).toEqual([missed.messageId, first.messageId]);
      expect(datastore.getDatasetById('inbox')!.messages[1].opened).toBeDefined();
    });

    it("should not bring back a message archived on another device while disconnected", async () => {
      const [archivedElsewhere, other] = [getMessage(), getMessage()];
      const { datastore, reconnect, receive } = await loadInbox(page([archivedElsewhere, other]));

      mockGetMessages.mockResolvedValueOnce(page([other]));
      await reconnect();
      receive({ event: 'read', messageId: archivedElsewhere.messageId });

      expect(inboxIds()).toEqual([other.messageId]);
      expect(datastore.getDatasetById('inbox')!.unreadCount).toBe(1);
    });

    it("should still count a read of a message that fell off the list", async () => {
      const [old, newest] = [
        { ...getMessage(), created: "2026-01-01T00:00:00Z" },
        { ...getMessage(), created: "2026-01-02T00:00:00Z" },
      ];
      const { datastore, reconnect, receive } = await loadInbox(page([old]));

      mockGetMessages.mockResolvedValueOnce(page([newest], { unreadCount: 2, nextCursor: 'after-newest' }));
      await reconnect();
      receive({ event: 'read', messageId: old.messageId });

      expect(datastore.getDatasetById('inbox')!.unreadCount).toBe(1);
    });

    it("should show a message once when it changed before its page was loaded", async () => {
      const at = (day: string) => ({ ...getMessage(), created: `2026-01-${day}T00:00:00Z` });
      const [newest, newer, old] = [at("03"), at("02"), at("01")];
      const { datastore, reconnect, receive } = await loadInbox(page([old]));

      // More than a page was missed, so the list starts over without the old message.
      mockGetMessages.mockResolvedValueOnce(page([newest], { unreadCount: 3, nextCursor: 'after-newest' }));
      await reconnect();
      receive({ event: 'read', messageId: old.messageId });
      mockGetMessages.mockResolvedValueOnce(page([newer, old], { unreadCount: 2 }));
      await datastore.fetchNextPageOfMessages({ datasetId: 'inbox' });

      const inbox = datastore.getDatasetById('inbox')!;
      expect(inboxIds()).toEqual([newest, newer, old].map(message => message.messageId));
      expect(inbox.messages[2].read).toBeDefined();
      expect(inbox.unreadCount).toBe(2);
    });

    it("should stop catching up for a list that has been replaced", async () => {
      const first = getMessage();
      const { datastore, reconnect, receive } = await loadInbox(page([first]));

      const live = getMessage();
      receive({ event: 'message', messageId: live.messageId, data: live });
      mockGetMessages.mockClear();
      const refreshed = reconnect();
      datastore.registerFeeds([]);
      await jest.advanceTimersByTimeAsync(SETTLE_MS);
      await refreshed;

      expect(mockGetMessages).not.toHaveBeenCalled();
    });

    it("should remember what another device read when the message is archived here", async () => {
      const message = getMessage();
      const { datastore, reconnect } = await loadInbox(page([message]));

      const readElsewhere = { ...message, read: "2026-01-01T00:00:00Z" };
      mockGetMessages.mockResolvedValueOnce(page([readElsewhere]));
      await reconnect();
      await datastore.archiveMessage({ message: readElsewhere });

      // Four is what the server reported for the archive.
      expect(datastore.getDatasetById('archive')!.unreadCount).toBe(4);
    });

    it.each([
      ["fails", () => mockGetMessages.mockRejectedValueOnce(new Error('offline'))],
      ["returns errors instead of data", () => mockGetMessages.mockResolvedValueOnce({ data: null, errors: [{}] })],
    ])("should leave the list alone when the refetch %s", async (_, fail) => {
      const first = getMessage();
      const { datastore, reconnect } = await loadInbox(page([first]));

      fail();
      await expect(reconnect()).resolves.toBeUndefined();

      expect(inboxIds()).toEqual([first.messageId]);
      expect(datastore.getDatasetById('inbox')!.unreadCount).toBe(1);
    });
  });

  describe("dataset rollbacks", () => {
    it("should rollback mutations across all datasets when API call fails", async () => {
      // Create a message that will appear in both inbox and archive datasets
      const sharedMessage = getMessage();

      // Mock to return the shared message only for inbox dataset
      mockGetMessages.mockImplementation(() => {
        return Promise.resolve({
          data: {
            count: 1,
            unreadCount: 1,
            messages: { nodes: [sharedMessage] },
          },
        });
      });

      mockGetUnreadMessageCount.mockResolvedValue(1);
      mockRead.mockRejectedValue(new Error("API Error"));

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      // Verify initial state - message is in inbox only
      // (archive dataset filters it out because it's not archived)
      expect(datastore.getDatasetById('inbox')?.messages).toHaveLength(1);
      expect(datastore.getDatasetById('inbox')?.messages[0].read).toBeUndefined();

      // Attempt to read the message - API will fail but error is swallowed
      await datastore.readMessage({ message: sharedMessage });

      // Verify rollback - message should still be unread in inbox
      expect(datastore.getDatasetById('inbox')?.messages).toHaveLength(1);
      expect(datastore.getDatasetById('inbox')?.messages[0].read).toBeUndefined();
      expect(datastore.getDatasetById('inbox')?.unreadCount).toBe(1);
    });

    it("should rollback archive operation that moves message between datasets", async () => {
      const messageToArchive = getMessage();

      // Mock to return message in inbox
      mockGetMessages.mockImplementation(() => {
        return Promise.resolve({
          data: {
            count: 1,
            unreadCount: 1,
            messages: { nodes: [messageToArchive] },
          },
        });
      });

      mockGetUnreadMessageCount.mockResolvedValue(1);

      // Mock the archive API call to fail
      mockArchive.mockRejectedValue(new Error("Archive API call failed"));

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });

      // Verify initial state - message is in inbox
      const inboxBefore = datastore.getDatasetById('inbox');
      expect(inboxBefore?.messages).toHaveLength(1);

      // Attempt to archive - API will fail but error is swallowed
      await datastore.archiveMessage({ message: messageToArchive });

      // Verify rollback - message should still be in inbox and not archived
      const inboxAfter = datastore.getDatasetById('inbox');
      expect(inboxAfter?.messages).toHaveLength(1);
      expect(inboxAfter?.messages[0].archived).toBeUndefined();
    });

    it("should call onError listener when rollback occurs", async () => {
      const testMessage = getMessage();

      mockGetMessages.mockResolvedValue({
        data: {
          count: 1,
          unreadCount: 1,
          messages: { nodes: [testMessage] },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(1);
      mockRead.mockRejectedValue(new Error("API Error"));

      const onErrorMock = jest.fn();
      const datastore = CourierInboxDatastore.shared;

      // Add a listener with onError callback
      const listener = new CourierInboxDataStoreListener({
        onError: onErrorMock,
      });
      datastore.addDataStoreListener(listener);

      await datastore.load({ canUseCache: false });

      // Attempt operation that will fail (error is swallowed)
      await datastore.readMessage({ message: testMessage });

      // Verify onError was called
      expect(onErrorMock).toHaveBeenCalledTimes(1);
      expect(onErrorMock).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('bulk archive with a stale global copy', () => {

    // A message can end up present in a dataset while the global store holds an
    // older, already-archived copy of it: loading a dataset syncs server results
    // into the global store but never overwrites an existing entry. When that
    // happens the row is rendered but archiveAllMessages skips it, because the
    // skip is decided from the global copy's archived flag rather than from what
    // the datasets actually hold. The row then cannot be cleared by archiving.
    it('archives a message the server still reports as unarchived, even if the global copy is already archived', async () => {
      const MESSAGE = getMessage();

      mockGetMessages.mockResolvedValue({
        data: {
          count: 1,
          unreadCount: 1,
          messages: { nodes: [MESSAGE] },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(1);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });
      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(1);

      // First archive-all works, and leaves the global copy marked archived.
      await datastore.archiveAllMessages();
      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(0);

      // The server still reports the message as unarchived, so a reload puts it
      // back into the inbox dataset. The global copy stays archived.
      await datastore.load({ canUseCache: false });
      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(1);

      // Archiving again has to clear the row it is showing.
      await datastore.archiveAllMessages();
      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(0);
    });

    it('archives read messages that are showing even if the global copy is already archived', async () => {
      const MESSAGE = getMessage({ read: "2021-01-01" });

      mockGetMessages.mockResolvedValue({
        data: {
          count: 1,
          unreadCount: 0,
          messages: { nodes: [MESSAGE] },
        },
      });
      mockGetUnreadMessageCount.mockResolvedValue(0);

      const datastore = CourierInboxDatastore.shared;
      await datastore.load({ canUseCache: false });
      await datastore.archiveReadMessages();
      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(0);

      await datastore.load({ canUseCache: false });
      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(1);

      await datastore.archiveReadMessages();
      expect(datastore.getDatasetById('inbox')?.messages.length).toBe(0);
    });
  });
});
