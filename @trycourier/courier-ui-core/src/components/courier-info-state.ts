import { CourierFactoryElement } from "./courier-element";
import { CourierButton, CourierButtonProps, CourierButtonVariants } from "./courier-button";
import { SystemThemeMode } from "../utils/system-theme-mode";

/**
 * Each instance's title rule carries this attribute. The styles live in the light
 * DOM, so without it two info states on one page (say, a light and a dark inbox)
 * would both match whichever title rule came last. The attribute goes inside
 * `:where()` so the rule keeps the specificity of a bare tag selector.
 */
const INSTANCE_ATTRIBUTE = 'data-courier-info-state';
let nextInstanceId = 0;

export type CourierInfoStateProps = {
  title?: {
    text?: string,
    textColor?: string,
    fontSize?: string,
    fontWeight?: string,
    fontFamily?: string
  };
  button: CourierButtonProps;
};

export class CourierInfoState extends CourierFactoryElement {

  static get id(): string {
    return 'courier-info-state';
  }

  // Props
  private _props!: CourierInfoStateProps;

  // Components
  private _title?: HTMLElement;
  private _button?: CourierButton;
  private _style?: HTMLStyleElement;
  private _instanceId = String(++nextInstanceId);

  constructor(props: CourierInfoStateProps) {
    super();
    // The browser builds custom elements with no args on cloneNode() / HTML parse (GitHub #150).
    if (!props) {
      this.markAsStub();
      return;
    }
    this._props = props;
  }

  defaultElement(): HTMLElement {
    const container = document.createElement('div');

    // Title
    this._title = document.createElement('h2');
    if (this._props.title?.text) {
      this._title.textContent = this._props.title.text;
    }

    // Button
    this._button = new CourierButton(this._props.button ?? CourierButtonVariants.secondary(this.currentSystemTheme));

    this._style = document.createElement('style');
    this._style.textContent = this.getStyles(this._props);

    this.setAttribute(INSTANCE_ATTRIBUTE, this._instanceId);
    container.className = 'container';
    container.appendChild(this._style);
    container.appendChild(this._title);
    container.appendChild(this._button);
    this.appendChild(container);

    return container;
  }

  protected onSystemThemeChange(_: SystemThemeMode) {
    this.updateStyles(this._props);
  }

  private getStyles(props: CourierInfoStateProps): string {

    // NOTE: These styles are injected into the light DOM (this component does not use
    // Shadow DOM), so every selector must be scoped to this element's tag name. A bare
    // `.container` selector would leak globally and clobber host-app styles. `:host` does
    // not match anything outside of a shadow root, so the element itself is targeted by tag.
    const id = CourierInfoState.id;

    return `
      ${id} {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
        width: 100%;
      }

      ${id} .container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 16px;
        text-align: center;
        padding: 24px;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
      }

      ${id} .container h2 {
        margin: 0;
      }

      ${id}:where([${INSTANCE_ATTRIBUTE}="${this._instanceId}"]) .container h2 {
        color: ${props.title?.textColor ?? 'red'};
        font-size: ${props.title?.fontSize ?? '16px'};
        font-weight: ${props.title?.fontWeight ?? '500'};
        font-family: ${props.title?.fontFamily ?? 'inherit'};
      }
    `;
  }

  public updateStyles(props: CourierInfoStateProps) {
    this._props = props;
    if (this._style) {
      this._style.textContent = this.getStyles(props);
    }
    if (this._button) {
      this._button.updateButton(props.button);
    }
  }

}
