import { CourierPreferences } from "../courier-preferences";
import { defaultDarkTheme, defaultLightTheme } from "../../types/courier-preferences-theme";

/**
 * A preference center follows the OS light/dark setting. Moving the element in the DOM (or a
 * framework reparenting it) removes and re-adds it, and it has to keep following the OS
 * afterwards, while one that's gone for good stops listening.
 */
describe("courier-preferences follows the system theme across a remount", () => {

  const realMatchMedia = window.matchMedia;
  let listeners: Set<(e: { matches: boolean }) => void>;
  let flip: (dark: boolean) => void;

  beforeEach(() => {
    listeners = new Set();
    let dark = false;

    (window as unknown as { matchMedia: unknown }).matchMedia = (media: string) => ({
      media,
      get matches() { return dark; },
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => { listeners.add(cb); },
      removeEventListener: (_: string, cb: (e: { matches: boolean }) => void) => { listeners.delete(cb); },
      addListener: () => { },
      removeListener: () => { },
      dispatchEvent: () => false,
      onchange: null
    });

    flip = (toDark: boolean) => {
      dark = toDark;
      listeners.forEach(cb => cb({ matches: toDark }));
    };
  });

  afterEach(() => {
    (window as unknown as { matchMedia: unknown }).matchMedia = realMatchMedia;
    while (document.body.firstChild) {
      document.body.firstChild.remove();
    }
    document.head.querySelectorAll("style[data-courier-preferences]").forEach(s => s.remove());
  });

  const lightColor = defaultLightTheme.container?.font?.color;
  const darkColor = defaultDarkTheme.container?.font?.color;

  function rootTextColor(): string | undefined {
    const css = document.head.querySelector("style[data-courier-preferences]")?.textContent ?? "";
    return /\.courier-preferences-root \{[^}]*?\bcolor: ([^;]+);/.exec(css)?.[1];
  }

  function mount(): CourierPreferences {
    const el = new CourierPreferences();
    document.body.appendChild(el);
    return el;
  }

  it("keeps following the OS after being moved in the DOM", () => {
    const el = mount();
    expect(lightColor).not.toBe(darkColor);
    expect(rootTextColor()).toBe(lightColor);

    const elsewhere = document.createElement("div");
    document.body.appendChild(elsewhere);
    elsewhere.appendChild(el);

    flip(true);
    expect(rootTextColor()).toBe(darkColor);

    flip(false);
    expect(rootTextColor()).toBe(lightColor);
  });

  it("picks up an OS switch that happened while it was detached", () => {
    const el = mount();

    el.remove();
    flip(true);
    document.body.appendChild(el);

    expect(rootTextColor()).toBe(darkColor);
  });

  it("stops listening to the OS once it's removed", () => {
    const el = mount();
    expect(listeners.size).toBeGreaterThan(0);

    el.remove();
    expect(listeners.size).toBe(0);
  });

});
