import { CourierToastThemeManager } from "../courier-toast-theme-manager";
import { defaultLightTheme } from "../courier-toast-theme";

function withSystemMode(mode: "light" | "dark", run: () => void) {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: mode === "dark",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as any;
  try {
    run();
  } finally {
    window.matchMedia = original;
  }
}

describe("CourierToastThemeManager", () => {
  it("applies a light theme set after the mode is forced to light on a dark system", () => {
    withSystemMode("dark", () => {
      const manager = new CourierToastThemeManager(defaultLightTheme);
      manager.setMode("light");
      manager.setLightTheme({ item: { backgroundColor: "#edeefc" } });
      expect(manager.getTheme().item?.backgroundColor).toBe("#edeefc");
      manager.cleanup();
    });
  });

  it("applies a dark theme set after the mode is forced to dark on a light system", () => {
    withSystemMode("light", () => {
      const manager = new CourierToastThemeManager(defaultLightTheme);
      manager.setMode("dark");
      manager.setDarkTheme({ item: { backgroundColor: "#111111" } });
      expect(manager.getTheme().item?.backgroundColor).toBe("#111111");
      manager.cleanup();
    });
  });

  it("does not apply the theme for the mode that is not in effect", () => {
    withSystemMode("dark", () => {
      const manager = new CourierToastThemeManager(defaultLightTheme);
      manager.setMode("dark");
      manager.setLightTheme({ item: { backgroundColor: "#edeefc" } });
      expect(manager.getTheme().item?.backgroundColor).not.toBe("#edeefc");
      manager.cleanup();
    });
  });
});
