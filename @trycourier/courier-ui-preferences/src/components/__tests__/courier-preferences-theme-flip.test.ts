// The root only references the child elements via `as` casts, so TS elides
// those imports and their `registerElement` side-effects never run on their own.
import "../courier-preferences-section";
import "../courier-preferences-topic";
import "../courier-channel-routing";
import "../courier-digest-schedule";
import "../courier-preference-toggle";

import { Courier, CourierPreferencePage } from "@trycourier/courier-js";
import { CourierPreferences } from "../courier-preferences";
import { defaultDarkTheme, defaultLightTheme } from "../../types/courier-preferences-theme";
import { stylesheetValue } from "./stylesheet-value";

/**
 * A theme change at runtime (`setMode`, or the system flipping light/dark) has
 * to reach every part of the element, not only the parts styled by the shared
 * stylesheet. The empty and error states bake their theme into the DOM when
 * they're built, so they have to be rebuilt when the theme changes.
 */

function emptyPage(description = ""): CourierPreferencePage {
  return {
    showCourierFooter: false,
    heading: "",
    description,
    sections: [],
    recipientPreferences: [],
  } as unknown as CourierPreferencePage;
}

function pageWithTopic(description: string): CourierPreferencePage {
  return {
    showCourierFooter: false,
    heading: "Preferences",
    description,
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

function mount(): CourierPreferences {
  const el = new CourierPreferences();
  document.body.appendChild(el);
  return el;
}

afterEach(() => {
  Courier.shared.signOut();
  jest.restoreAllMocks();
  while (document.body.firstChild) {
    document.body.firstChild.remove();
  }
});

describe("courier-preferences theme flip", () => {
  it("rebuilds the empty state with the new mode's colors", () => {
    const el = mount();
    el.setPreviewData(emptyPage());

    const lightTitle = el.querySelector("courier-info-state h2")!;
    expect(stylesheetValue(lightTitle, "color")).toBe(defaultLightTheme.empty!.title!.font!.color);

    el.setMode("dark");

    const darkTitle = el.querySelector("courier-info-state h2")!;
    expect(stylesheetValue(darkTitle, "color")).toBe(defaultDarkTheme.empty!.title!.font!.color);
  });

  it("rebuilds the error state with the new mode's theme", async () => {
    Courier.shared.signIn({ userId: "user-1", jwt: "test-jwt" });
    jest
      .spyOn(Courier.shared.client!.preferences, "getPreferencePage")
      .mockRejectedValue(new Error("Request failed"));

    const el = mount();
    el.setLightTheme({ error: { title: { text: "Light: couldn't load" } } });
    el.setDarkTheme({ error: { title: { text: "Dark: couldn't load" } } });

    // Let the coalesced refresh run and its rejected fetch settle.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.querySelector(".courier-preferences-error-title")?.textContent).toBe("Light: couldn't load");

    el.setMode("dark");

    expect(el.querySelector(".courier-preferences-error-title")?.textContent).toBe("Dark: couldn't load");
  });

  it("recolors the header description when sections are showing", () => {
    const el = mount();
    el.setPreviewData(pageWithTopic("Pick what you hear about."));

    const subtitle = () => el.querySelector<HTMLElement>(".courier-preferences-header-subtitle")!;
    expect(subtitle().style.color).toBe(hexToRgb(defaultLightTheme.subtitle!.color!));

    el.setMode("dark");

    expect(subtitle().style.color).toBe(hexToRgb(defaultDarkTheme.subtitle!.color!));
  });
});

/** jsdom serializes inline colors as `rgb(r, g, b)`. */
function hexToRgb(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}
