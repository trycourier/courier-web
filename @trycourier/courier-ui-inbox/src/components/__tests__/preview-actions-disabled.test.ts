import { CourierIconButton } from "@trycourier/courier-ui-core";
import { InboxMessage } from "@trycourier/courier-js";
import { CourierInbox } from "../courier-inbox";

/**
 * The header menu's actions (read all, archive all, archive read) act on the signed-in
 * user's messages. A preview shows sample messages, so its menu must not open.
 */
describe("Header action menu in preview mode", () => {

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

  afterEach(() => {
    document.body.innerHTML = "";
  });

  const messages: InboxMessage[] = [{ messageId: "sample-1", title: "Sample" }];

  function mountInbox(attributes: Record<string, string> = {}): CourierInbox {
    const inbox = new CourierInbox();
    for (const [name, value] of Object.entries(attributes)) {
      inbox.setAttribute(name, value);
    }
    document.body.appendChild(inbox);
    return inbox;
  }

  function menuButton(inbox: CourierInbox): CourierIconButton {
    return inbox.querySelector<CourierIconButton>(`.header-content > ${CourierIconButton.id}`)!;
  }

  function isDisabled(inbox: CourierInbox): boolean {
    return menuButton(inbox).shadowRoot!.querySelector("button")!.disabled;
  }

  function isMenuOpen(inbox: CourierInbox): boolean {
    return Array.from(inbox.querySelectorAll("courier-inbox-option-menu"))
      .some(menu => menu.classList.contains("displayed"));
  }

  it("opens the menu in a live inbox", () => {
    const inbox = mountInbox();
    expect(isDisabled(inbox)).toBe(false);
    menuButton(inbox).click();
    expect(isMenuOpen(inbox)).toBe(true);
  });

  it("is disabled when mounted with the preview attribute", () => {
    const inbox = mountInbox({ preview: "true" });
    expect(isDisabled(inbox)).toBe(true);
    menuButton(inbox).click();
    expect(isMenuOpen(inbox)).toBe(false);
  });

  it("is disabled by preview data, and enabled again once it is cleared", () => {
    const inbox = mountInbox();
    inbox.setPreviewData(messages);
    expect(isDisabled(inbox)).toBe(true);
    menuButton(inbox).click();
    expect(isMenuOpen(inbox)).toBe(false);

    inbox.setPreviewData(null);
    expect(isDisabled(inbox)).toBe(false);
  });

  it("follows the preview attribute as it changes", () => {
    const inbox = mountInbox();
    inbox.setAttribute("preview", "true");
    expect(isDisabled(inbox)).toBe(true);
    inbox.removeAttribute("preview");
    expect(isDisabled(inbox)).toBe(false);
  });

  it("stays disabled when the theme changes", () => {
    const inbox = mountInbox({ preview: "true" });
    inbox.setMode("dark");
    expect(isDisabled(inbox)).toBe(true);
  });

});
