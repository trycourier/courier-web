import type { Type } from '@angular/core';
import { AlignmentComponent } from './pages/alignment.component';
import { CustomHeaderComponent } from './pages/custom-header.component';
import { CustomHeightComponent } from './pages/custom-height.component';
import { CustomListItemsComponent } from './pages/custom-list-items.component';
import { CustomMenuButtonComponent } from './pages/custom-menu-button.component';
import { CustomOtherComponent } from './pages/custom-other.component';
import { ElementRefComponent } from './pages/element-ref.component';
import { HooksComponent } from './pages/hooks.component';
import { InboxActionsComponent } from './pages/inbox-actions.component';
import { InboxCustomFeedComponent } from './pages/inbox-custom-feed.component';
import { InboxCustomTabsComponent } from './pages/inbox-custom-tabs.component';
import { InboxDefaultComponent } from './pages/inbox-default.component';
import { InboxPopupMenuDefaultComponent } from './pages/inbox-popup-menu-default.component';
import { InboxStylesComponent } from './pages/inbox-styles.component';
import { InboxThemeComponent } from './pages/inbox-theme.component';
import { MarkdownListItemComponent } from './pages/markdown-list-item.component';
import { PopupCustomFeedComponent } from './pages/popup-custom-feed.component';
import { PopupCustomListItemComponent } from './pages/popup-custom-list-item.component';
import { PopupMenuThemeComponent } from './pages/popup-menu-theme.component';
import { PreferencesDefaultComponent } from './pages/preferences-default.component';
import { PreferencesStyledComponent } from './pages/preferences-styled.component';
import { ToastAutoDismissComponent } from './pages/toast-auto-dismiss.component';
import { ToastBasicComponent } from './pages/toast-basic.component';
import { ToastCustomComponent } from './pages/toast-custom.component';
import { ToastThemedComponent } from './pages/toast-themed.component';

// Every demo, in catalog order. The catalog page, the routes, and each page's
// header all come from this list.

export type Example = {
  path: string;
  title: string;
  description: string;
  /** Source file under src/, linked from the page header. */
  file: string;
  component: Type<unknown>;
};

export type ExampleSection = {
  title: string;
  examples: Example[];
};

export const catalog: ExampleSection[] = [
  {
    title: 'Inbox',
    examples: [
      { path: '/examples/inbox', title: 'Default', description: 'The inbox with no configuration.', file: 'app/pages/inbox-default.component.ts', component: InboxDefaultComponent },
      { path: '/examples/inbox-custom-feed', title: 'Feeds', description: 'Four feeds with their own icons, each filtered by message tags.', file: 'app/pages/inbox-custom-feed.component.ts', component: InboxCustomFeedComponent },
      { path: '/examples/inbox-custom-tabs', title: 'Tabs', description: 'One feed split into All, Unread, Read, Important, and Archived tabs.', file: 'app/pages/inbox-custom-tabs.component.ts', component: InboxCustomTabsComponent },
      { path: '/examples/inbox-custom-height', title: 'Height', description: 'An inbox capped at half the window height. The list scrolls inside it.', file: 'app/pages/custom-height.component.ts', component: CustomHeightComponent },
      { path: '/examples/inbox-theme', title: 'Theme', description: 'A custom font and purple accent across the header, tabs, and messages.', file: 'app/pages/inbox-theme.component.ts', component: InboxThemeComponent },
      { path: '/examples/inbox-styles', title: 'Action styles', description: 'Filled, outlined, and link actions, side by side under three themes.', file: 'app/pages/inbox-styles.component.ts', component: InboxStylesComponent },
      { path: '/examples/inbox-header', title: 'Custom header', description: 'Your own header, driven by the selected feed and tab.', file: 'app/pages/custom-header.component.ts', component: CustomHeaderComponent },
      { path: '/examples/inbox-list-item', title: 'Custom list item', description: 'Render each message with your own component.', file: 'app/pages/custom-list-items.component.ts', component: CustomListItemsComponent },
      { path: '/examples/inbox-actions', title: 'Message events', description: 'Handle message clicks, action clicks, and long presses.', file: 'app/pages/inbox-actions.component.ts', component: InboxActionsComponent },
      { path: '/examples/markdown', title: 'Markdown', description: 'Render message previews as Markdown in a custom list item.', file: 'app/pages/markdown-list-item.component.ts', component: MarkdownListItemComponent },
      { path: '/examples/element-ref', title: 'Element ref', description: 'Call methods on the underlying inbox element through its host element.', file: 'app/pages/element-ref.component.ts', component: ElementRefComponent },
    ],
  },
  {
    title: 'Popup menu',
    examples: [
      { path: '/examples/inbox-popup-menu', title: 'Default', description: 'A bell button that opens the inbox in a popup.', file: 'app/pages/inbox-popup-menu-default.component.ts', component: InboxPopupMenuDefaultComponent },
      { path: '/examples/inbox-popup-menu-custom-feed', title: 'Feeds', description: 'The same four feeds as the inbox example, inside the popup.', file: 'app/pages/popup-custom-feed.component.ts', component: PopupCustomFeedComponent },
      { path: '/examples/inbox-popup-menu-button', title: 'Custom button', description: 'Your own trigger button, showing the unread count.', file: 'app/pages/custom-menu-button.component.ts', component: CustomMenuButtonComponent },
      { path: '/examples/inbox-popup-list-item', title: 'Custom list item', description: 'Render each message in the popup with your own component.', file: 'app/pages/popup-custom-list-item.component.ts', component: PopupCustomListItemComponent },
      { path: '/examples/inbox-popup-menu-theme', title: 'Theme', description: 'The same theme on the popup, its button, and its feeds.', file: 'app/pages/popup-menu-theme.component.ts', component: PopupMenuThemeComponent },
      { path: '/examples/inbox-popup-everything-else', title: 'Custom states', description: 'Your own loading, empty, error, and "load more" states in the popup.', file: 'app/pages/custom-other.component.ts', component: CustomOtherComponent },
      { path: '/examples/alignment', title: 'Alignment', description: 'Position and size the popup relative to its button.', file: 'app/pages/alignment.component.ts', component: AlignmentComponent },
    ],
  },
  {
    title: 'Toast',
    examples: [
      { path: '/examples/toast-basic', title: 'Default', description: 'Show a toast with the default look.', file: 'app/pages/toast-basic.component.ts', component: ToastBasicComponent },
      { path: '/examples/toast-themed', title: 'Theme', description: 'Toasts with a custom font, colors, and icon.', file: 'app/pages/toast-themed.component.ts', component: ToastThemedComponent },
      { path: '/examples/toast-custom', title: 'Custom toast', description: 'Render each toast with your own component and buttons.', file: 'app/pages/toast-custom.component.ts', component: ToastCustomComponent },
      { path: '/examples/toast-auto-dismiss', title: 'Auto-dismiss', description: 'Toasts that close on a timer, paused while you hover.', file: 'app/pages/toast-auto-dismiss.component.ts', component: ToastAutoDismissComponent },
    ],
  },
  {
    title: 'Preferences',
    examples: [
      { path: '/examples/preferences', title: 'Default', description: 'Let users choose which messages they get, and on which channels.', file: 'app/pages/preferences-default.component.ts', component: PreferencesDefaultComponent },
      { path: '/examples/preferences-styled', title: 'Theme', description: 'A custom font and purple accent, with light and dark variants that follow the system theme.', file: 'app/pages/preferences-styled.component.ts', component: PreferencesStyledComponent },
    ],
  },
  {
    title: 'Hooks',
    examples: [
      { path: '/examples/hooks', title: 'Hooks only', description: 'Build your own UI from the inbox and preferences hooks, without Courier components.', file: 'app/pages/hooks.component.ts', component: HooksComponent },
    ],
  },
];

export const examples = catalog.flatMap(section => section.examples);

export const sourceUrl = (file: string) =>
  `https://github.com/trycourier/courier-web/blob/main/examples/angular/src/${file}`;
