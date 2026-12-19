import { Courier } from "@trycourier/courier-js";
import { CourierInbox } from "../courier-inbox";
import { CourierInboxDatastore } from "../../datastore/inbox-datastore";
import { defaultFeeds } from "../../types/inbox-defaults";

/**
 * The inbox reloads everything when it mounts signed in, when the reader presses the list's
 * retry button, and when the host sets new feeds. Each reload can fail (e.g. network), and a
 * failure mustn't become an unhandled promise rejection or leave the loading skeleton up: it's
 * logged and the list shows its error state.
 */
describe("A failed inbox reload", () => {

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
    jest.spyOn(CourierInboxDatastore.shared, "load").mockRejectedValue(new Error("Network down"));
    Courier.shared.signIn({ userId: "user-1", jwt: "test-jwt" });
    loggedError = jest.spyOn(Courier.shared.client!.options.logger, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    process.off("unhandledRejection", onUnhandled);
    Courier.shared.signOut();
    jest.restoreAllMocks();
    while (document.body.firstChild) {
      document.body.firstChild.remove();
    }
  });

  /** Let floating promises settle and Node report any that rejected unhandled. */
  function settle(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 0));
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

  it("shows the error state when the first load on mount fails", async () => {
    const inbox = await mountInbox();

    expect(unhandled).toEqual([]);
    expect(loggedError).toHaveBeenCalledWith("Inbox failed to refresh", expect.any(Error));
    expect(errorState(inbox)?.textContent).toContain("Network down");
  });

  it("shows the error state again when retrying fails", async () => {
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
    const inbox = await mountInbox();
    loggedError.mockClear();

    inbox.setFeeds(defaultFeeds());
    await settle();

    expect(unhandled).toEqual([]);
    expect(loggedError).toHaveBeenCalledWith("Inbox failed to refresh", expect.any(Error));
    expect(errorState(inbox)).not.toBeNull();
  });

});
