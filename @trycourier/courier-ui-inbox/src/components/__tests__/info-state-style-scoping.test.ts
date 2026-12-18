import { CourierInfoState } from "@trycourier/courier-ui-core";

/**
 * Regression test for C-18926.
 *
 * The inbox empty / error state is rendered by `CourierInfoState`, which mounts
 * into the light DOM (no Shadow DOM). It previously injected a `<style>` with a
 * bare, global `.container { ... }` rule. That rule leaked out of the component
 * and clobbered any `.container` class in the host app, breaking page layouts.
 *
 * All selectors must be scoped to the `courier-info-state` tag so the styles
 * cannot match elements outside the component.
 */
describe("CourierInfoState style scoping (C-18926)", () => {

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

  function getInjectedCss(): string {
    const state = new CourierInfoState({
      title: { text: "No messages" },
      button: { mode: "light", text: "Retry" },
    });
    const element = state.defaultElement();
    const style = element.querySelector("style");
    expect(style).not.toBeNull();
    return style!.textContent ?? "";
  }

  it("scopes every rule to the courier-info-state tag", () => {
    const css = getInjectedCss();

    expect(css).toContain(`${CourierInfoState.id} .container`);
    expect(css).toContain(`${CourierInfoState.id} .container h2`);
  });

  it("does not emit a global (unscoped) .container rule", () => {
    const css = getInjectedCss();

    // Sanity check: the rules genuinely reference `.container`.
    expect(css).toContain(".container");

    // Remove every properly-scoped occurrence (the tag, optionally narrowed to
    // one instance); if a bare `.container` (the leaking selector) remains, the
    // styles can still escape the component.
    const scoped = new RegExp(`${CourierInfoState.id}(:where\\([^)]*\\))? \\.container`, "g");
    const stripped = css.replace(scoped, "");
    expect(stripped).not.toContain(".container");
  });

  it("does not rely on :host, which never matches in the light DOM", () => {
    const css = getInjectedCss();
    expect(css).not.toContain(":host");
  });

  it("keeps each instance's title look to itself", () => {
    // Two info states on one page, e.g. a light inbox and a dark one.
    const light = new CourierInfoState({
      title: { text: "No messages", textColor: "#171717" },
      button: { mode: "light", text: "Retry" },
    });
    const dark = new CourierInfoState({
      title: { text: "No messages", textColor: "#FFFFFF" },
      button: { mode: "dark", text: "Retry" },
    });
    document.body.append(light, dark);
    light.build(undefined);
    dark.build(undefined);

    expect(titleColor(light)).toBe("#171717");
    expect(titleColor(dark)).toBe("#FFFFFF");

    light.remove();
    dark.remove();
  });

  /** The title color from the last stylesheet rule that matches the instance's title. */
  function titleColor(state: CourierInfoState): string | undefined {
    const title = state.querySelector("h2")!;
    let color: string | undefined;
    for (const sheet of Array.from(document.styleSheets)) {
      for (const rule of Array.from(sheet.cssRules)) {
        if (rule instanceof CSSStyleRule && title.matches(rule.selectorText)) {
          color = rule.style.getPropertyValue("color") || color;
        }
      }
    }
    return color;
  }

});
