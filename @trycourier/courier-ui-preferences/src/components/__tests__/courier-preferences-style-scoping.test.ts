// The root only references the child elements via `as` casts, so TS elides
// those imports and their `registerElement` side-effects never run on their own.
import "../courier-preferences-section";
import "../courier-preferences-topic";
import "../courier-channel-routing";
import "../courier-digest-schedule";
import "../courier-preference-toggle";

import { CourierPreferencePage } from "@trycourier/courier-js";
import { CourierComponentThemeMode } from "@trycourier/courier-ui-core";
import { CourierPreferences } from "../courier-preferences";
import { defaultDarkTheme, defaultLightTheme } from "../../types/courier-preferences-theme";
import { stylesheetValue } from "./stylesheet-value";

/**
 * Two `<courier-preferences>` on one page can run different themes (one forced
 * light, one forced dark). The components style themselves through `<style>`
 * tags in the light DOM, which apply to the whole document, so each element's
 * rules have to match only that element's subtree.
 */

function pageWithTopic(): CourierPreferencePage {
  return {
    showCourierFooter: false,
    heading: "",
    description: "",
    sections: [
      {
        sectionId: "s1",
        name: "Marketing",
        hasCustomRouting: false,
        routingOptions: ["email"],
        topics: [{ templateId: "t1", templateName: "Promotions", defaultStatus: "OPTED_IN" }],
      },
    ],
    recipientPreferences: [],
  } as unknown as CourierPreferencePage;
}

function emptyPage(): CourierPreferencePage {
  return {
    showCourierFooter: false,
    heading: "",
    description: "",
    sections: [],
    recipientPreferences: [],
  } as unknown as CourierPreferencePage;
}

function mount(mode: CourierComponentThemeMode, page: CourierPreferencePage): CourierPreferences {
  const el = new CourierPreferences();
  el.setAttribute("mode", mode);
  document.body.appendChild(el);
  el.setPreviewData(page);
  return el;
}

function colorOf(root: Element, selector: string): string | undefined {
  const target = root.querySelector(selector);
  expect(target).not.toBeNull();
  return stylesheetValue(target!, "color");
}

afterEach(() => {
  while (document.body.firstChild) {
    document.body.firstChild.remove();
  }
});

describe("courier-preferences style scoping", () => {
  it("keeps each element's own colors when two elements run different modes", () => {
    const light = mount("light", pageWithTopic());
    const dark = mount("dark", pageWithTopic());

    expect(colorOf(light, ".courier-preferences-root")).toBe(defaultLightTheme.container!.font!.color);
    expect(colorOf(dark, ".courier-preferences-root")).toBe(defaultDarkTheme.container!.font!.color);

    expect(colorOf(light, ".courier-pref-section-title")).toBe(defaultLightTheme.section!.title!.color);
    expect(colorOf(dark, ".courier-pref-section-title")).toBe(defaultDarkTheme.section!.title!.color);

    expect(colorOf(light, ".courier-pref-topic-name")).toBe(defaultLightTheme.topic!.title!.color);
    expect(colorOf(dark, ".courier-pref-topic-name")).toBe(defaultDarkTheme.topic!.title!.color);
  });

  it("keeps each element's own empty-state colors", () => {
    const light = mount("light", emptyPage());
    const dark = mount("dark", emptyPage());

    expect(colorOf(light, "courier-info-state h2")).toBe(defaultLightTheme.empty!.title!.font!.color);
    expect(colorOf(dark, "courier-info-state h2")).toBe(defaultDarkTheme.empty!.title!.font!.color);
  });

  it("removes an element's styles once nothing uses them", async () => {
    const el = mount("dark", pageWithTopic());
    const scope = el.getAttribute("data-courier-preferences-theme");
    expect(scope).toBeTruthy();

    const scopedStyles = () =>
      document.head.querySelectorAll(`style[data-courier-preferences-theme="${scope}"]`);
    // Root, section, and topic each style themselves from the element's theme.
    expect(scopedStyles()).toHaveLength(3);

    el.remove();
    // Removal waits a microtask, so a re-render that drops and re-adds the
    // children in one go keeps the same tags.
    await Promise.resolve();
    expect(scopedStyles()).toHaveLength(0);
  });

  it("keeps the same style tags, in place, across a re-render", () => {
    const el = mount("light", pageWithTopic());
    const scope = el.getAttribute("data-courier-preferences-theme");
    const topicStyle = () =>
      document.head.querySelector(`style[data-courier-preferences-topic][data-courier-preferences-theme="${scope}"]`);
    const before = topicStyle();
    expect(before).not.toBeNull();

    // Host CSS added after mount, at the same specificity as the component's
    // rules, wins by coming later. A re-render mustn't jump ahead of it.
    const hostOverride = document.createElement("style");
    document.head.appendChild(hostOverride);

    el.setPreviewData(pageWithTopic());

    expect(topicStyle()).toBe(before);
    expect(before!.compareDocumentPosition(hostOverride) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    hostOverride.remove();
  });
});
