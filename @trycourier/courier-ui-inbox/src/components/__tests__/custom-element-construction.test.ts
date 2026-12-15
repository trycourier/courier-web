import { CourierInboxList } from "../courier-inbox-list";
import { CourierInboxHeader } from "../courier-inbox-header";
import { CourierInboxPaginationListItem } from "../courier-inbox-pagination-list-item";
import { CourierInboxListItem } from "../courier-inbox-list-item";
import { CourierInboxMenuButton } from "../courier-inbox-menu-button";
import { CourierInboxFeedButton } from "../courier-inbox-feed-button";
import { CourierInboxTabs } from "../courier-inbox-tabs";
import { CourierInboxOptionMenu } from "../courier-inbox-option-menu";
import { CourierInboxOptionMenuItem } from "../courier-inbox-option-menu-item";
import { CourierUnreadCountBadge } from "../courier-unread-count-badge";
import { CourierInboxListItemMenu } from "../courier-inbox-list-item-menu";
import { CourierInboxSkeletonList } from "../courier-inbox-skeleton-list";
import { CourierInboxSkeletonListItem } from "../courier-inbox-skeleton-list-item";
import { CourierInfoState } from "@trycourier/courier-ui-core";

// Positional/required-arg elements, built the way the browser builds them: with nothing.
const ARG_ELEMENTS: Array<[string, () => unknown, string]> = [
  ["CourierInboxListItem", () => new (CourierInboxListItem as any)(), CourierInboxListItem.id],
  ["CourierInboxMenuButton", () => new (CourierInboxMenuButton as any)(), CourierInboxMenuButton.id],
  ["CourierInboxFeedButton", () => new (CourierInboxFeedButton as any)(), CourierInboxFeedButton.id],
  ["CourierInboxTabs", () => new (CourierInboxTabs as any)(), CourierInboxTabs.id],
  ["CourierInboxOptionMenu", () => new (CourierInboxOptionMenu as any)(), CourierInboxOptionMenu.id],
  ["CourierInboxOptionMenuItem", () => new (CourierInboxOptionMenuItem as any)(), CourierInboxOptionMenuItem.id],
  ["CourierUnreadCountBadge", () => new (CourierUnreadCountBadge as any)(), CourierUnreadCountBadge.id],
  ["CourierInboxListItemMenu", () => new (CourierInboxListItemMenu as any)(), CourierInboxListItemMenu.id],
  ["CourierInboxSkeletonList", () => new (CourierInboxSkeletonList as any)(), CourierInboxSkeletonList.id],
  ["CourierInboxSkeletonListItem", () => new (CourierInboxSkeletonListItem as any)(), CourierInboxSkeletonListItem.id],
  // Not exported; reach it through its registered tag.
  ["CourierSkeletonAnimatedRow", () => new (customElements.get("courier-skeleton-animated-row") as any)(), "courier-skeleton-animated-row"],
  ["CourierInfoState", () => new (CourierInfoState as any)(), CourierInfoState.id],
];

/**
 * Regression tests for https://github.com/trycourier/courier-web/issues/150
 *
 * These components are registered as Custom Elements, so the browser may invoke
 * their constructors with no arguments (for example, during `cloneNode()` from a
 * DOM snapshot library). Previously the constructors destructured `props`
 * unconditionally and threw `TypeError: Cannot read properties of undefined`.
 */
describe("Custom Element parameterless construction (issue #150)", () => {

  // jsdom does not implement matchMedia, which a base-class constructor relies on.
  beforeAll(() => {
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

  it("CourierInboxList does not throw when constructed without props", () => {
    expect(() => new CourierInboxList()).not.toThrow();
  });

  it("CourierInboxHeader does not throw when constructed without props", () => {
    expect(() => new CourierInboxHeader()).not.toThrow();
  });

  it("CourierInboxPaginationListItem does not throw when constructed without props", () => {
    expect(() => new CourierInboxPaginationListItem()).not.toThrow();
  });

  it.each(ARG_ELEMENTS)("%s does not throw when constructed without args", (_name, construct) => {
    expect(construct).not.toThrow();
  });

  // cloneNode() reports constructor errors to window instead of throwing them.
  it("cloneNode on a tree of every inbox element reports no errors", () => {
    const container = document.createElement("div");
    for (const [, , id] of ARG_ELEMENTS) {
      container.appendChild(document.createElement(id));
    }
    const errors: string[] = [];
    const onError = (e: ErrorEvent) => { errors.push(e.message); e.preventDefault(); };
    window.addEventListener("error", onError);
    try {
      container.cloneNode(true);
    } finally {
      window.removeEventListener("error", onError);
    }
    expect(errors).toEqual([]);
  });

  // A clone that gets inserted (or an innerHTML upgrade) connects the stubs; they must stay inert.
  it("inserting and removing a clone of every inbox element reports no errors", () => {
    const container = document.createElement("div");
    for (const [, , id] of ARG_ELEMENTS) {
      container.appendChild(document.createElement(id));
    }
    container.appendChild(document.createElement(CourierInboxList.id));
    container.appendChild(document.createElement(CourierInboxHeader.id));
    container.appendChild(document.createElement(CourierInboxPaginationListItem.id));
    const errors: string[] = [];
    const onError = (e: ErrorEvent) => { errors.push(e.message); e.preventDefault(); };
    window.addEventListener("error", onError);
    try {
      const clone = container.cloneNode(true) as HTMLElement;
      document.body.appendChild(clone);
      clone.remove();
    } finally {
      window.removeEventListener("error", onError);
    }
    expect(errors).toEqual([]);
  });

  it("cloneNode on a tree containing these elements does not throw", () => {
    const container = document.createElement("div");
    container.appendChild(document.createElement(CourierInboxList.id));
    container.appendChild(document.createElement(CourierInboxHeader.id));
    container.appendChild(document.createElement(CourierInboxPaginationListItem.id));

    expect(() => container.cloneNode(true)).not.toThrow();
  });

});
