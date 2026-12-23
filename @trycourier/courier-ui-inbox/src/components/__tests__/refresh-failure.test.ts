import { Courier, CourierGetInboxMessagesResponse, InboxMessage } from "@trycourier/courier-js";
import { CourierInbox } from "../courier-inbox";
import { CourierInboxDatastore } from "../../datastore/inbox-datastore";
import { defaultFeeds } from "../../types/inbox-defaults";

/**
 * The inbox reloads every tab when a user signs in, when it mounts signed in, when the reader
 * presses the list's retry button, and when the host sets new feeds. Each reload can fail (e.g.
 * network), and a failure mustn't become an unhandled promise rejection or leave the loading
 * skeleton up: it's logged, and the list shows its error state when the tab on screen failed.
 */

beforeAll(() => {
  // jsdom has no layout, so no scrolling either. Setting feeds scrolls the list to the top.
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = () => {};
  }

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
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }
});

let unhandled: unknown[];
const onUnhandled = (reason: unknown) => { unhandled.push(reason); };
let loggedError: jest.SpyInstance;

beforeEach(() => {
  unhandled = [];
  process.on("unhandledRejection", onUnhandled);
});

afterEach(() => {
  process.off("unhandledRejection", onUnhandled);
  Courier.shared.signOut();
  jest.restoreAllMocks();
  while (document.body.firstChild) {
    document.body.firstChild.remove();
  }
});

function signIn() {
  Courier.shared.signIn({ userId: "user-1", jwt: "test-jwt" });
  loggedError = jest.spyOn(Courier.shared.client!.options.logger, "error").mockImplementation(() => {});
}

/** Let floating promises settle and Node report any that rejected unhandled. */
function settle(ms = 0): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function mountInbox(): Promise<CourierInbox> {
  const inbox = new CourierInbox();
  document.body.appendChild(inbox);
  await settle();
  return inbox;
}

function errorState(inbox: CourierInbox): Element | null {
  return inbox.querySelector("courier-inbox-list courier-info-state");
}

describe("A failed inbox reload", () => {

  beforeEach(() => {
    jest.spyOn(CourierInboxDatastore.shared, "load").mockRejectedValue(new Error("Network down"));
  });

  it("shows the error state when the first load on mount fails", async () => {
    signIn();
    const inbox = await mountInbox();

    expect(unhandled).toEqual([]);
    expect(loggedError).toHaveBeenCalledWith("Inbox failed to refresh", expect.any(Error));
    expect(errorState(inbox)?.textContent).toContain("Network down");
  });

  it("shows the error state when the load after sign-in fails", async () => {
    // The common order: the element is on the page before the app signs the user in.
    const inbox = await mountInbox();
    signIn();
    await settle();

    expect(unhandled).toEqual([]);
    expect(loggedError).toHaveBeenCalledWith("Inbox failed to refresh", expect.any(Error));
    expect(errorState(inbox)?.textContent).toContain("Network down");
  });

  it("shows the error state again when retrying fails", async () => {
    signIn();
    const inbox = await mountInbox();
    loggedError.mockClear();

    const retry = errorState(inbox)?.querySelector("courier-button")?.shadowRoot?.querySelector("button");
    expect(retry).toBeTruthy();
    retry!.click();
    await settle();

    expect(unhandled).toEqual([]);
    expect(loggedError).toHaveBeenCalledWith("Inbox failed to refresh", expect.any(Error));
    expect(errorState(inbox)).not.toBeNull();
  });

  it("shows the error state when loading new feeds fails", async () => {
    signIn();
    const inbox = await mountInbox();
    loggedError.mockClear();

    inbox.setFeeds(defaultFeeds());
    await settle();

    expect(unhandled).toEqual([]);
    expect(loggedError).toHaveBeenCalledWith("Inbox failed to refresh", expect.any(Error));
    expect(errorState(inbox)).not.toBeNull();
  });

});

describe("A failed reload of one tab", () => {

  const message: InboxMessage = { messageId: "m1", title: "Hello" };

  function page(messages: InboxMessage[]): CourierGetInboxMessagesResponse {
    return {
      data: {
        unreadCount: messages.length,
        messages: { nodes: messages, pageInfo: { hasNextPage: false, startCursor: undefined } },
      },
    } as CourierGetInboxMessagesResponse;
  }

  function renderedMessages(inbox: CourierInbox): number {
    return inbox.querySelectorAll("courier-inbox-list courier-inbox-list-item").length;
  }

  beforeEach(() => {
    signIn();
    // Realtime isn't under test, and jsdom would try to open a real socket.
    jest.spyOn(CourierInboxDatastore.shared, "listenForUpdates").mockResolvedValue();
  });

  it("leaves the tab on screen alone when a different tab fails", async () => {
    // The default feeds load "All Messages" (on screen) and "Archived Messages" (not shown).
    jest.spyOn(Courier.shared.client!.inbox, "getMessages").mockImplementation(async (props) => {
      if (props?.filter?.archived) {
        await settle(20);
        throw new Error("Archived failed");
      }
      return page([message]);
    });

    const inbox = await mountInbox();
    await settle(50);

    expect(unhandled).toEqual([]);
    expect(loggedError).toHaveBeenCalledWith("Inbox failed to refresh", expect.any(Error));
    expect(errorState(inbox)).toBeNull();
    expect(renderedMessages(inbox)).toBe(1);
  });

  it.each([
    ["setting feeds", (inbox: CourierInbox) => { inbox.setFeeds(defaultFeeds()); }],
    ["calling refresh()", (inbox: CourierInbox) => { void inbox.refresh(); }],
  ])("doesn't put a stale failure over a newer reload that succeeded (%s)", async (_, reload) => {
    // The mount's reload of the tab on screen hangs; a newer reload of it succeeds.
    let failMountLoad!: (err: Error) => void;
    let onScreenLoads = 0;
    jest.spyOn(Courier.shared.client!.inbox, "getMessages").mockImplementation((props) => {
      if (!props?.filter?.archived && onScreenLoads++ === 0) {
        return new Promise((_, reject) => { failMountLoad = reject; });
      }
      return Promise.resolve(page([message]));
    });

    const inbox = await mountInbox();
    reload(inbox);
    await settle();
    expect(renderedMessages(inbox)).toBe(1);

    failMountLoad(new Error("Network down"));
    await settle();

    expect(unhandled).toEqual([]);
    expect(errorState(inbox)).toBeNull();
    expect(renderedMessages(inbox)).toBe(1);
  });

});

describe("A reload that overlaps something else", () => {

  type Load = { user: string, archived: boolean, resolve: (ids: string[]) => void, reject: () => void };
  let loads: Load[];

  /** Sign a user in. Each request then waits in `loads` for the test to answer it. */
  function signInAs(userId: string, jwt = `${userId}-jwt`) {
    Courier.shared.signIn({ userId, jwt });
    jest.spyOn(Courier.shared.client!.options.logger, "error").mockImplementation(() => {});
  }

  function shown(inbox: CourierInbox): string {
    return inbox.querySelector("courier-inbox-list")?.textContent ?? "";
  }

  function rows(inbox: CourierInbox): number {
    return inbox.querySelectorAll("courier-inbox-list courier-inbox-list-item").length;
  }

  function skeleton(inbox: CourierInbox): Element | null {
    return inbox.querySelector("courier-inbox-list courier-inbox-skeleton-list");
  }

  /** Answer every waiting request with one message per tab, titled after the user it's for. */
  async function answerAll() {
    loads.splice(0).forEach(load => load.resolve([`${load.user}-${load.archived ? "archived" : "inbox"}`]));
    await settle();
  }

  async function failAll() {
    loads.splice(0).forEach(load => load.reject());
    await settle();
  }

  beforeEach(() => {
    loads = [];
    jest.spyOn(CourierInboxDatastore.shared, "listenForUpdates").mockResolvedValue();

    signInAs("setup");
    const inboxClient = Object.getPrototypeOf(Courier.shared.client!.inbox);
    jest.spyOn(inboxClient, "getMessages").mockImplementation(function (this: any, props: any) {
      return new Promise((resolve, reject) => {
        loads.push({
          user: this.options.userId,
          archived: Boolean(props?.filter?.archived),
          resolve: ids => resolve({
            data: {
              unreadCount: ids.length,
              messages: { nodes: ids.map(id => ({ messageId: id, title: id })), pageInfo: { hasNextPage: false } },
            },
          }),
          reject: () => reject(new Error("Network down")),
        });
      });
    });
    Courier.shared.signOut();
  });

  it("keeps the messages on screen when a reload after renewing the token fails", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    await answerAll();
    expect(rows(inbox)).toBe(1);

    signInAs("ann", "renewed-jwt");
    await failAll();

    expect(unhandled).toEqual([]);
    expect(errorState(inbox)).toBeNull();
    expect(rows(inbox)).toBe(1);
  });

  it("never shows the previous user's messages when the next user's reload fails", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    await answerAll();
    expect(shown(inbox)).toContain("ann-inbox");

    signInAs("bob");
    expect(skeleton(inbox)).not.toBeNull();
    await failAll();
    expect(errorState(inbox)?.textContent).toContain("Network down");

    // Opening the archive, and coming back, fetches rather than serving ann's copy.
    inbox.selectFeed("archive_feed");
    expect(shown(inbox)).not.toContain("ann");
    await answerAll();
    inbox.selectFeed("inbox_feed");
    expect(shown(inbox)).not.toContain("ann");
    await answerAll();
    expect(shown(inbox)).toContain("bob-inbox");
  });

  it("drops the previous user's response when it arrives after the next user's", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    const annLoads = loads.splice(0);

    signInAs("bob");
    await answerAll();
    annLoads.forEach(load => load.resolve(["ann-late"]));
    await settle();

    expect(shown(inbox)).toContain("bob-inbox");
    expect(shown(inbox)).not.toContain("ann");
  });

  it("ignores the previous user's unread count and failed actions when they arrive after the switch", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    await answerAll();

    const annInbox = Courier.shared.client!.inbox;
    let sendCounts!: (counts: Record<string, number>) => void;
    jest.spyOn(annInbox, "getUnreadCounts").mockReturnValue(new Promise(resolve => { sendCounts = resolve; }));
    let failActions!: () => void;
    const failing = new Promise<never>((_, reject) => { failActions = () => reject(new Error("Network down")); });
    jest.spyOn(annInbox, "read").mockReturnValue(failing);
    jest.spyOn(annInbox, "batchOpen").mockReturnValue(failing);
    jest.spyOn(annInbox, "click").mockReturnValue(failing);

    const [message] = CourierInboxDatastore.shared.getDatasetById("all_messages")!.messages;
    void CourierInboxDatastore.shared.loadUnreadCountsForTabs(["all_messages"]);
    void CourierInboxDatastore.shared.readMessage({ message });
    void CourierInboxDatastore.shared.openMessage({ message });
    void (CourierInboxDatastore.shared as any).flushBatchOpen();
    void CourierInboxDatastore.shared.clickMessage({ message: { ...message, trackingIds: { clickTrackingId: "t1" } } });
    void CourierInboxDatastore.shared.clickMessageAction({ messageId: message.messageId, action: { data: { trackingId: "t2" } } });

    expect(annInbox.read).toHaveBeenCalled();
    expect(annInbox.batchOpen).toHaveBeenCalled();
    expect(annInbox.click).toHaveBeenCalledTimes(2);

    signInAs("bob");
    await answerAll();
    sendCounts({ all_messages: 42 });
    failActions();
    await settle();

    const dataset = CourierInboxDatastore.shared.getDatasetById("all_messages");
    expect(dataset?.messages.map(m => m.messageId)).toEqual(["bob-inbox"]);
    expect(dataset?.unreadCount).toBe(1);
    expect(shown(inbox)).toContain("bob-inbox");
  });

  it.each([
    ["after the next user signs in", true],
    ["before the next user signs in", false],
  ])("shows the skeleton in a new inbox mounted %s", async (_, signInFirst) => {
    signInAs("ann");
    const annInbox = await mountInbox();
    await answerAll();
    annInbox.remove();
    Courier.shared.signOut();

    if (signInFirst) signInAs("bob");
    const inbox = await mountInbox();
    if (!signInFirst) signInAs("bob");
    await settle();

    expect(skeleton(inbox)).not.toBeNull();
    expect(shown(inbox)).not.toContain("No Messages");

    await answerAll();
    expect(shown(inbox)).toContain("bob-inbox");
  });

  it("still says there are no messages once the next user's empty inbox has loaded", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    await answerAll();

    signInAs("bob");
    loads.splice(0).forEach(load => load.resolve([]));
    await settle();

    expect(skeleton(inbox)).toBeNull();
    expect(shown(inbox)).toContain("No Messages");
  });

  it("drops the previous user's response when new feeds were set while it was loading", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    const annLoads = loads.splice(0);
    inbox.setFeeds(defaultFeeds());
    await answerAll();

    signInAs("bob");
    await answerAll();
    annLoads.forEach(load => load.resolve(["ann-late"]));
    await settle();

    expect(shown(inbox)).toContain("bob-inbox");
    expect(shown(inbox)).not.toContain("ann");
  });

  it("keeps a tab's messages when a duplicate request for them fails", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    const [reload] = loads.filter(load => load.archived);

    // Opening the archive before the first reload has answered requests it a second time.
    inbox.selectFeed("archive_feed");
    const duplicate = loads.filter(load => load.archived)[1];
    reload.resolve(["ann-archived"]);
    await settle();
    duplicate.reject();
    await settle();

    expect(errorState(inbox)).toBeNull();
    expect(shown(inbox)).toContain("ann-archived");
  });

  it("doesn't send the previous user's queued opens as the next user", async () => {
    signInAs("ann");
    const inboxClient = Object.getPrototypeOf(Courier.shared.client!.inbox);
    const batchOpen = jest.spyOn(inboxClient, "batchOpen").mockResolvedValue(undefined);
    await mountInbox();
    await answerAll();
    const [message] = CourierInboxDatastore.shared.getDatasetById("all_messages")!.messages;

    CourierInboxDatastore.shared.openMessage({ message });
    signInAs("bob");
    await settle(200);

    expect(batchOpen).not.toHaveBeenCalled();
  });

  it("reloads datasets the host registered besides the inbox's own tabs", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    CourierInboxDatastore.shared.registerFeeds([
      ...inbox.getFeeds(),
      { feedId: "extra", title: "Extra", tabs: [{ datasetId: "extra", title: "Extra", filter: { tags: ["extra"] } }] },
    ]);
    void CourierInboxDatastore.shared.load({ canUseCache: false });
    await answerAll();
    expect(CourierInboxDatastore.shared.getDatasetById("extra")?.messages).toHaveLength(1);

    signInAs("bob");
    expect(CourierInboxDatastore.shared.getDatasetById("extra")?.messages).toEqual([]);
    expect(CourierInboxDatastore.shared.getDatasetById("extra")?.unreadCount).toBe(0);
    await answerAll();

    expect(CourierInboxDatastore.shared.getDatasetById("extra")?.messages.map(m => m.messageId)).toEqual(["bob-inbox"]);
  });

  it("shows the error state when refresh() replaces another load and both fail", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    const refreshed = inbox.refresh();
    await Promise.all([expect(refreshed).rejects.toThrow("Network down"), failAll()]);
    await settle();

    expect(unhandled).toEqual([]);
    expect(skeleton(inbox)).toBeNull();
    expect(errorState(inbox)?.textContent).toContain("Network down");
  });

  it("leaves preview data alone when a live load it replaced fails", async () => {
    signInAs("ann");
    const inbox = await mountInbox();
    inbox.setPreviewData([]);
    await failAll();

    expect(unhandled).toEqual([]);
    expect(errorState(inbox)?.textContent).toContain("No Messages");
    expect(errorState(inbox)?.textContent).not.toContain("Network down");
  });

});
