import { InboxAction, InboxMessage } from "@trycourier/courier-js";
import { CourierInbox } from "../courier-inbox";
import { CourierInboxPopupMenu } from "../courier-inbox-popup-menu";

/**
 * Clicking a message's action button opens the action's link, unless the host handles the click
 * with a callback or prevents the DOM event.
 */

beforeAll(() => {
  // jsdom ships none of these, and mounting the element relies on them.
  Element.prototype.scrollTo ??= () => {};
  if (!globalThis.crypto?.getRandomValues) {
    Object.defineProperty(globalThis, "crypto", { writable: true, value: require("node:crypto").webcrypto });
  }
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});

let open: jest.SpyInstance;

beforeEach(() => {
  open = jest.spyOn(window, "open").mockImplementation(() => null);
});

afterEach(() => {
  jest.restoreAllMocks();
  document.body.replaceChildren();
});

const mount = <T extends CourierInbox | CourierInboxPopupMenu>(element: T, action: InboxAction): T => {
  const message: InboxMessage = { messageId: "1", title: "Order shipped", actions: [action] };
  element.setAttribute("preview", "true");
  document.body.appendChild(element);
  element.setPreviewData([message]);
  return element;
};

const clickAction = (element: HTMLElement) => {
  const button = element.querySelector("courier-inbox-list-item courier-button");
  button!.shadowRoot!.querySelector("button")!.click();
};

const TRACK_ORDER: InboxAction = { content: "Track order", href: "https://example.com/orders/1" };
const OPENED = ["https://example.com/orders/1", "_blank", "noopener,noreferrer"];

describe("clicking an action", () => {
  it("opens its link in a new tab", () => {
    clickAction(mount(new CourierInbox(), TRACK_ORDER));

    expect(open.mock.calls).toEqual([OPENED]);
  });

  it("resolves a relative link against the page", () => {
    clickAction(mount(new CourierInbox(), { content: "Track order", href: "/orders/1" }));

    expect(open.mock.calls[0][0]).toBe(new URL("/orders/1", document.baseURI).href);
  });

  it.each([
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "java\nscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "http://",
    "",
    " \n",
    "#",
    " # ",
    undefined,
  ])("ignores %p", (href) => {
    clickAction(mount(new CourierInbox(), { content: "Nope", href }));

    expect(open).not.toHaveBeenCalled();
  });

  it("leaves the click to the host's handler", () => {
    const inbox = mount(new CourierInbox(), TRACK_ORDER);
    const handler = jest.fn();
    inbox.onMessageActionClick(handler);

    clickAction(inbox);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });

  it("opens the link again once the handler is removed", () => {
    const inbox = mount(new CourierInbox(), TRACK_ORDER);
    inbox.onMessageActionClick(jest.fn());
    inbox.onMessageActionClick(undefined);

    clickAction(inbox);

    expect(open).toHaveBeenCalledTimes(1);
  });

  it("doesn't open the link when a listener on the page prevents the event", () => {
    const listener = jest.fn((event: Event) => event.preventDefault());
    document.addEventListener("message-action-click", listener, { once: true });

    clickAction(mount(new CourierInbox(), TRACK_ORDER));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });
});

describe("clicking an action in the popup menu", () => {
  it("opens its link", () => {
    clickAction(mount(new CourierInboxPopupMenu(), TRACK_ORDER));

    expect(open.mock.calls).toEqual([OPENED]);
  });

  // The React and Vue wrappers always pass their prop on, set or not.
  it("opens its link and closes when the host passes no handler", () => {
    const menu = mount(new CourierInboxPopupMenu(), TRACK_ORDER);
    menu.onMessageActionClick(undefined);
    const close = jest.spyOn(menu, "closePopup");

    clickAction(menu);

    expect(open.mock.calls).toEqual([OPENED]);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("calls a handler that was set before the menu was mounted", () => {
    const menu = new CourierInboxPopupMenu();
    const handler = jest.fn();
    menu.onMessageActionClick(handler);

    clickAction(mount(menu, TRACK_ORDER));

    expect(handler).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });

  it("calls the host's handler and closes, without opening the link", () => {
    const menu = mount(new CourierInboxPopupMenu(), TRACK_ORDER);
    const handler = jest.fn();
    menu.onMessageActionClick(handler);
    const close = jest.spyOn(menu, "closePopup");

    clickAction(menu);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });
});
