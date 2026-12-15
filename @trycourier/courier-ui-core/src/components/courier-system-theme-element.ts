import { addSystemThemeModeListener, getSystemThemeMode, SystemThemeMode } from "../utils/system-theme-mode";
import { CourierBaseElement } from "./courier-base-element";

export class CourierSystemThemeElement extends CourierBaseElement {

  static get id(): string {
    return 'courier-system-theme-element';
  }

  // State
  private _currentSystemTheme: SystemThemeMode;
  public get currentSystemTheme() {
    return this._currentSystemTheme;
  }

  // System theme
  private _systemThemeCleanup: (() => void) | undefined;

  constructor() {
    super();

    // Get the initial system theme
    this._currentSystemTheme = getSystemThemeMode();

    // Set up the system theme listener
    this._systemThemeCleanup = addSystemThemeModeListener(mode => {
      this._currentSystemTheme = mode;
      this.onSystemThemeChange(mode);
    });
  }

  protected markAsStub(): void {
    super.markAsStub();
    // A stub never unmounts, so drop the listener now instead of leaking it.
    this._systemThemeCleanup?.();
    this._systemThemeCleanup = undefined;
  }

  protected onComponentUnmounted() {
    this._systemThemeCleanup?.();
    super.onComponentUnmounted();
  }

  protected onSystemThemeChange(_: SystemThemeMode): void {
    // Default implementation does nothing
  }

}