import { Courier, InboxClient, InboxMessage, InboxMessageEvent } from "@trycourier/courier-js";
import { CourierInbox } from "../courier-inbox";
import { CourierInboxDatastore } from "../../datastore/inbox-datastore";
import { CourierInboxDataStoreListener } from "../../datastore/datastore-listener";

/**
 * Reading, archiving and tracking a message each send a request of their own. When one fails,
 * the list keeps its messages, the change is undone, and the host hears about the error.
 */

const datastore = CourierInboxDatastore.shared;
const NETWORK_DOWN = new Error("Network down");

let onError: jest.Mock;
let hostListener: CourierInboxDataStoreListener;

beforeAll(() => {
  // jsdom ships neither of these, and mounting the element relies on both.
  if (!globalThis.crypto?.getRandomValues) {
    Object.defineProperty(globalThis, "crypto", {
      writable: true,
      value: require("node:crypto").webcrypto,
    });
  }

  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
    });
  }
});

beforeEach(() => {
  Courier.shared.signIn({ userId: "user-1", jwt: "test-jwt" });
  const client = Courier.shared.client!;
  jest.spyOn(client.options.logger, "error").mockImplementation(() => {});
  for (const request of ["read", "unread", "archive", "readAll", "archiveAll", "batchOpen", "click"] as const) {
    jest.spyOn(client.inbox, request).mockRejectedValue(NETWORK_DOWN);
  }
  jest.spyOn(datastore, "listenForUpdates").mockResolvedValue();

  onError = jest.fn();
  hostListener = new CourierInboxDataStoreListener({ onError });
  datastore.addDataStoreListener(hostListener);
});

afterEach(() => {
  datastore.removeDataStoreListener(hostListener);
  document.body.replaceChildren();
  Courier.shared.signOut();
  jest.restoreAllMocks();
});

function message(id: string, fields: Partial<InboxMessage> = {}): InboxMessage {
  return { messageId: id, title: id, trackingIds: { clickTrackingId: `click-${id}` }, ...fields };
}

/** Mount an inbox whose load answers with these messages, or never answers. */
async function mountInbox(nodes: InboxMessage[] | "loading"): Promise<CourierInbox> {
  jest.spyOn(Courier.shared.client!.inbox, "getMessages").mockImplementation(async props => {
    if (nodes === "loading") {
      return new Promise(() => {});
    }
    const archived = Boolean(props?.filter?.archived);
    return {
      data: {
        unreadCount: archived ? 0 : nodes.filter(node => !node.read).length,
        messages: { nodes: archived ? [] : nodes, pageInfo: { hasNextPage: false } },
      },
    } as any;
  });
  const inbox = new CourierInbox();
  document.body.appendChild(inbox);
  await settle();
  return inbox;
}

function settle(ms = 0): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function onScreen(inbox: CourierInbox) {
  const list = inbox.querySelector("courier-inbox-list")!;
  return {
    messages: [...list.querySelectorAll("courier-inbox-list-item")].map(item => ({
      title: item.querySelector(".title")?.textContent,
      unread: item.classList.contains("unread"),
    })),
    state: list.querySelector("courier-info-state h2")?.textContent ?? null,
    loading: list.querySelector("courier-inbox-skeleton-list") !== null,
  };
}

/** Open requests are batched, so this sends the batch rather than waiting for its timer. */
async function open(target: InboxMessage) {
  await datastore.openMessage({ message: target });
  await (datastore as any).flushBatchOpen();
}

describe("A failed request for a message on screen", () => {

  it.each<[string, (target: InboxMessage) => Promise<unknown>]>([
    ["read", target => datastore.readMessage({ message: target })],
    ["archive", target => datastore.archiveMessage({ message: target })],
    ["read all", () => datastore.readAllMessages()],
    ["archive all", () => datastore.archiveAllMessages()],
    ["open tracking", open],
    ["click tracking", target => datastore.clickMessage({ message: target })],
    ["action click tracking", target => datastore.clickMessageAction({ messageId: target.messageId, action: { data: { trackingId: "action" } } })],
  ])("keeps the list: %s", async (_, act) => {
    const inbox = await mountInbox([message("one"), message("two")]);
    const before = onScreen(inbox);
    expect(before.messages).toEqual([{ title: "one", unread: true }, { title: "two", unread: true }]);

    await act(datastore.getDatasetById("all_messages")!.messages[0]);
    await settle();

    expect(onScreen(inbox)).toEqual(before);
    expect(onError).toHaveBeenCalledWith(NETWORK_DOWN);
  });

  it("undoes a failed read and a failed archive", async () => {
    await mountInbox([message("one"), message("two")]);
    const [one, two] = datastore.getDatasetById("all_messages")!.messages;

    await datastore.readMessage({ message: one });
    await datastore.archiveMessage({ message: two });

    const { messages, unreadCount } = datastore.getDatasetById("all_messages")!;
    expect(messages.map(({ messageId, read }) => ({ messageId, read }))).toEqual([
      { messageId: "one", read: undefined },
      { messageId: "two", read: undefined },
    ]);
    expect(unreadCount).toBe(2);
  });

  it("brings back the only message after a failed archive", async () => {
    const inbox = await mountInbox([message("one")]);
    const before = onScreen(inbox);

    await datastore.archiveMessage({ message: datastore.getDatasetById("all_messages")!.messages[0] });

    expect(onScreen(inbox)).toEqual(before);
  });

});

describe("A failed request while other changes are made", () => {

  type Outcome = "fails" | "succeeds";
  let answer: Record<string, (outcome: Outcome) => Promise<void>>;

  /** Hold read and archive requests, for the test to answer by message ID. */
  beforeEach(() => {
    answer = {};
    const { inbox } = Courier.shared.client!;
    for (const request of [inbox.read, inbox.archive] as unknown as jest.Mock[]) {
      request.mockImplementation(({ messageId }) => new Promise<void>((resolve, reject) => {
        answer[messageId] = async outcome => {
          if (outcome === "fails") reject(NETWORK_DOWN); else resolve();
          await settle();
        };
      }));
    }
  });

  const messages = () => datastore.getDatasetById("all_messages")!.messages;
  const row = (title: string, unread = true) => ({ title, unread });

  it.each<[Outcome, Outcome, boolean, boolean, number]>([
    ["fails", "fails", true, true, 2],
    ["fails", "succeeds", true, false, 1],
    ["succeeds", "fails", false, true, 1],
  ])("undoes only what failed: the first read %s, the second %s", async (first, second, oneUnread, twoUnread, unreadCount) => {
    const expected = [row("one", oneUnread), row("two", twoUnread)];

    for (const order of [["one", "two"], ["two", "one"]]) {
      const inbox = await mountInbox([message("one"), message("two")]);
      const [one, two] = messages();
      datastore.readMessage({ message: one });
      datastore.readMessage({ message: two });
      expect(onScreen(inbox).messages).toEqual([row("one", false), row("two", false)]);

      for (const id of order) {
        await answer[id](id === "one" ? first : second);
      }

      expect(onScreen(inbox).messages).toEqual(expected);
      expect(datastore.getDatasetById("all_messages")!.unreadCount).toBe(unreadCount);
      inbox.remove();
    }
  });

  it("brings back every message when archiving several in a row fails", async () => {
    const ids = ["one", "two", "three"];
    const inbox = await mountInbox(ids.map(id => message(id)));
    for (const target of messages()) {
      datastore.archiveMessage({ message: target });
    }
    expect(onScreen(inbox).state).toBe("No Messages");

    for (const id of ids) {
      await answer[id]("fails");
    }

    expect(onScreen(inbox).messages).toEqual(ids.map(id => row(id)));
    expect(datastore.getDatasetById("archived_messages")!.messages).toEqual([]);
  });

  it("keeps a message that arrived in the meantime", async () => {
    let receive!: (event: any) => void;
    (datastore.listenForUpdates as jest.Mock).mockRestore();
    const { socket } = Courier.shared.client!.inbox;
    jest.spyOn(socket, "connect").mockResolvedValue();
    jest.spyOn(socket, "addMessageEventListener").mockImplementation(listener => {
      receive = listener;
      return () => {};
    });
    const inbox = await mountInbox([message("one")]);

    datastore.readMessage({ message: messages()[0] });
    receive({ event: InboxMessageEvent.NewMessage, messageId: "new", data: message("new") });
    await answer.one("fails");

    expect(onScreen(inbox).messages).toEqual([row("new"), row("one")]);
    expect(datastore.getDatasetById("all_messages")!.unreadCount).toBe(2);
  });

  it("tells a host about a new message once", async () => {
    await mountInbox([message("one")]);
    const added: string[] = [];
    const listener = new CourierInboxDataStoreListener({ onMessageAdd: ({ messageId }) => added.push(messageId) });
    datastore.addDataStoreListener(listener);

    datastore.readMessage({ message: messages()[0] });
    (datastore as any).applyChange(() => datastore.addMessage(message("new")));
    await answer.one("fails");

    datastore.removeDataStoreListener(listener);
    expect(added).toEqual(["new"]);
  });

  it("keeps what loads in the meantime", async () => {
    let finishLoading!: () => void;
    const inbox = await mountInbox([message("one")]);
    datastore.registerFeeds(inbox.getFeeds());
    jest.spyOn(Courier.shared.client!.inbox, "getMessages").mockImplementation(async props => {
      const archived = Boolean(props?.filter?.archived);
      if (archived) await new Promise<void>(resolve => { finishLoading = resolve; });
      const nodes = archived ? [message("old", { archived: "2026-01-01T00:00:00Z" })] : [message("one")];
      return { data: { unreadCount: 1, messages: { nodes, pageInfo: { hasNextPage: false } } } } as any;
    });
    await datastore.load({ canUseCache: false, datasetIds: ["all_messages"] });

    datastore.archiveMessage({ message: messages()[0] });
    inbox.selectFeed("archive_feed");
    finishLoading();
    await settle();
    await answer.one("fails");

    expect(onScreen(inbox)).toMatchObject({ messages: [row("old")], state: null });
    expect(messages().map(({ messageId }) => messageId)).toEqual(["one"]);
  });

});

describe("A failed request while the error state is up", () => {

  async function mountFailedInbox(): Promise<CourierInbox> {
    jest.spyOn(Courier.shared.client!.inbox, "getMessages").mockRejectedValue(NETWORK_DOWN);
    const inbox = new CourierInbox();
    document.body.appendChild(inbox);
    await settle();
    expect(onScreen(inbox).state).toBe(NETWORK_DOWN.message);
    return inbox;
  }

  it.each<[string, () => Promise<unknown>]>([
    ["read all", () => datastore.readAllMessages()],
    ["archive all", () => datastore.archiveAllMessages()],
    ["archive read", () => datastore.archiveReadMessages()],
  ])("leaves the error state and its Retry up: %s", async (_, act) => {
    const inbox = await mountFailedInbox();
    jest.spyOn(Courier.shared.client!.inbox, "archiveRead").mockRejectedValue(NETWORK_DOWN);

    await act();

    expect(onScreen(inbox)).toMatchObject({ loading: false, state: NETWORK_DOWN.message });
  });

  it.each<[string, () => Promise<unknown>]>([
    ["read all", () => datastore.readAllMessages()],
    ["archive all", () => datastore.archiveAllMessages()],
    ["archive read", () => datastore.archiveReadMessages()],
  ])("leaves a failed refresh's error up when there were no messages: %s", async (_, act) => {
    const inbox = await mountInbox([]);
    jest.spyOn(Courier.shared.client!.inbox, "getMessages").mockRejectedValueOnce(NETWORK_DOWN);
    await inbox.refresh().catch(() => {});
    expect(onScreen(inbox).state).toBe(NETWORK_DOWN.message);
    jest.spyOn(Courier.shared.client!.inbox, "archiveRead").mockRejectedValue(NETWORK_DOWN);

    await act();
    expect(onScreen(inbox)).toMatchObject({ loading: false, state: NETWORK_DOWN.message });

    // A refresh that works still replaces the error.
    await inbox.refresh();
    expect(onScreen(inbox).state).toBe("No Messages");
  });

  it("leaves the error state up when a message has arrived since", async () => {
    const inbox = await mountFailedInbox();
    (datastore as any).applyChange(() => datastore.addMessage(message("new")));

    await datastore.readAllMessages();

    expect(onScreen(inbox)).toMatchObject({ loading: false, state: NETWORK_DOWN.message });
  });

  it("shows the skeleton, not the last user's error, once someone else signs in", async () => {
    const inbox = await mountFailedInbox();

    // On the prototype, because the inbox starts loading as soon as someone signs in.
    jest.spyOn(InboxClient.prototype, "getMessages").mockReturnValue(new Promise(() => {}));
    Courier.shared.signIn({ userId: "user-2", jwt: "test-jwt" });
    await settle();

    expect(onScreen(inbox)).toMatchObject({ loading: true, state: null });
  });

});

describe("A failed tracking request with no messages on screen", () => {

  it("leaves the empty state up", async () => {
    const inbox = await mountInbox([]);
    expect(onScreen(inbox).state).toBe("No Messages");

    await datastore.clickMessage({ message: message("gone") });

    expect(onScreen(inbox).state).toBe("No Messages");
    expect(onError).toHaveBeenCalledWith(NETWORK_DOWN);
  });

  it("leaves the skeleton up while messages load", async () => {
    const inbox = await mountInbox("loading");
    expect(onScreen(inbox).loading).toBe(true);

    await datastore.clickMessage({ message: message("gone") });

    expect(onScreen(inbox)).toMatchObject({ loading: true, state: null });
  });

});
