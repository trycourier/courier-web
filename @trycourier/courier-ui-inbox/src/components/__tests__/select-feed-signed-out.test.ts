import { Courier } from "@trycourier/courier-js";
import { CourierInbox } from "../courier-inbox";
import { CourierInboxDatastore } from "../../datastore/inbox-datastore";

/**
 * Switching feeds or tabs loads the new tab's messages in the background. A page
 * can switch feeds before anyone signs in, and the load it starts mustn't turn
 * into an unhandled promise rejection: before sign-in there's nothing to load
 * yet (signing in loads every tab), and a failed load is reported, not thrown.
 */
describe("Selecting a feed or tab", () => {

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

  function mountInbox(): CourierInbox {
    const inbox = new CourierInbox();
    document.body.appendChild(inbox);
    return inbox;
  }

  /** Let floating promises settle and Node report any that rejected unhandled. */
  function settle(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 0));
  }

  it("doesn't reject unhandled when no user is signed in", async () => {
    const inbox = mountInbox();
    const load = jest.spyOn(CourierInboxDatastore.shared, "load");

    inbox.selectFeed("archive_feed");
    inbox.selectTab("archived_messages");
    await settle();

    expect(unhandled).toEqual([]);
    expect(load).not.toHaveBeenCalled();
    expect(inbox.getHeaderFeeds().find(feed => feed.isSelected)?.feedId).toBe("archive_feed");
  });

  it("shows the error state for a failed load instead of rejecting unhandled", async () => {
    const inbox = mountInbox();
    jest.spyOn(CourierInboxDatastore.shared, "load").mockRejectedValue(new Error("Network down"));
    Courier.shared.signIn({ userId: "user-1", jwt: "test-jwt" });
    jest.spyOn(Courier.shared.client!.options.logger, "warn").mockImplementation(() => {});
    const error = jest.spyOn(Courier.shared.client!.options.logger, "error").mockImplementation(() => {});
    await settle();

    inbox.selectFeed("archive_feed");
    await settle();

    expect(unhandled).toEqual([]);
    expect(error).toHaveBeenCalledWith("Inbox failed to load tab", expect.any(Error));
    // The list shows its error state rather than a loading skeleton that never resolves.
    expect(inbox.querySelector("courier-inbox-list courier-info-state")).not.toBeNull();
  });

  it("doesn't show a stale failure on a tab the user has moved on from", async () => {
    const inbox = mountInbox();
    let rejectArchive!: (err: Error) => void;
    jest.spyOn(CourierInboxDatastore.shared, "load").mockImplementation((props) => {
      if (props?.datasetIds?.includes("archived_messages")) {
        return new Promise<void>((_, reject) => { rejectArchive = reject; });
      }
      return Promise.resolve();
    });
    Courier.shared.signIn({ userId: "user-1", jwt: "test-jwt" });
    jest.spyOn(Courier.shared.client!.options.logger, "error").mockImplementation(() => {});
    await settle();

    inbox.selectFeed("archive_feed");
    inbox.selectFeed("inbox_feed");
    rejectArchive(new Error("Network down"));
    await settle();

    expect(unhandled).toEqual([]);
    expect(inbox.querySelector("courier-inbox-list courier-info-state")).toBeNull();
  });

  it("doesn't let a slow failure override a newer load of the same tab", async () => {
    const inbox = mountInbox();
    let rejectFirstArchiveLoad: ((err: Error) => void) | undefined;
    jest.spyOn(CourierInboxDatastore.shared, "load").mockImplementation((props) => {
      if (props?.datasetIds?.includes("archived_messages") && !rejectFirstArchiveLoad) {
        return new Promise<void>((_, reject) => { rejectFirstArchiveLoad = reject; });
      }
      return Promise.resolve();
    });
    Courier.shared.signIn({ userId: "user-1", jwt: "test-jwt" });
    jest.spyOn(Courier.shared.client!.options.logger, "error").mockImplementation(() => {});
    await settle();

    // Switch away and back while the first archive load is still in flight. The
    // second archive load succeeds, then the first one fails.
    inbox.selectFeed("archive_feed");
    inbox.selectFeed("inbox_feed");
    inbox.selectFeed("archive_feed");
    await settle();
    rejectFirstArchiveLoad!(new Error("Network down"));
    await settle();

    expect(unhandled).toEqual([]);
    expect(inbox.querySelector("courier-inbox-list courier-info-state")).toBeNull();
  });

});
