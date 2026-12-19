import { CourierInboxTheme, defaultDarkTheme, defaultLightTheme } from "../../types/courier-inbox-theme";
import { CourierInboxThemeManager } from "../../types/courier-inbox-theme-manager";
import { CourierInboxList } from "../courier-inbox-list";

/**
 * The list's error and empty states are `CourierInfoState`s, which bake their title color into
 * their own `<style>` when built. A theme change has to restyle whichever one is showing, or a
 * switch to dark mode leaves it wearing the light theme's colors.
 */
describe("the list's info states follow a theme change", () => {

  beforeAll(() => {
    // jsdom does not implement matchMedia, which the theme manager relies on.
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
    while (document.body.firstChild) {
      document.body.firstChild.remove();
    }
  });

  function mountList(): { list: CourierInboxList; themeManager: CourierInboxThemeManager } {
    const themeManager = new CourierInboxThemeManager(defaultLightTheme);
    themeManager.setMode("light");
    const list = new CourierInboxList({
      themeManager,
      canClickListItems: false,
      canLongPressListItems: false,
      onRefresh: () => {},
      onPaginationTrigger: () => {},
      onMessageClick: () => {},
      onMessageActionClick: () => {},
      onMessageLongPress: () => {},
    });
    document.body.appendChild(list);
    return { list, themeManager };
  }

  function titleColor(list: CourierInboxList): string | undefined {
    const css = list.querySelector("courier-info-state style")?.textContent ?? "";
    return /h2 \{[^}]*?color: ([^;]+);/.exec(css)?.[1];
  }

  const errorColor = (theme: CourierInboxTheme) => theme.inbox?.error?.title?.font?.color;
  const emptyColor = (theme: CourierInboxTheme) => theme.inbox?.empty?.title?.font?.color;

  it("restyles the error state on setMode", () => {
    const { list, themeManager } = mountList();
    list.setError(new Error("Network down"));

    expect(errorColor(defaultLightTheme)).not.toBe(errorColor(defaultDarkTheme));
    expect(titleColor(list)).toBe(errorColor(defaultLightTheme));

    themeManager.setMode("dark");
    expect(titleColor(list)).toBe(errorColor(defaultDarkTheme));

    themeManager.setMode("light");
    expect(titleColor(list)).toBe(errorColor(defaultLightTheme));
  });

  it("restyles the empty state on setMode", () => {
    const { list, themeManager } = mountList();
    list.setDataSet({ id: "inbox", messages: [], unreadCount: 0, canPaginate: false, paginationCursor: null });

    expect(titleColor(list)).toBe(emptyColor(defaultLightTheme));

    themeManager.setMode("dark");
    expect(titleColor(list)).toBe(emptyColor(defaultDarkTheme));
  });

});
