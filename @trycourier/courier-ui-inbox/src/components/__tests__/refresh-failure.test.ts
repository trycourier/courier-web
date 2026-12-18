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
