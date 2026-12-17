import type { Component } from 'vue';
import Alignment from './Alignment.vue';
import CustomHeader from './CustomHeader.vue';
import CustomHeight from './CustomHeight.vue';
import CustomListItems from './CustomListItems.vue';
import CustomMenuButton from './CustomMenuButton.vue';
import CustomOther from './CustomOther.vue';
import ElementRef from './ElementRef.vue';
import Hooks from './Hooks.vue';
import InboxActions from './InboxActions.vue';
import InboxCustomFeed from './InboxCustomFeed.vue';
import InboxCustomTabs from './InboxCustomTabs.vue';
import InboxDefault from './InboxDefault.vue';
import InboxPopupMenuDefault from './InboxPopupMenuDefault.vue';
import InboxStyles from './InboxStyles.vue';
import InboxTheme from './InboxTheme.vue';
import MarkdownListItem from './MarkdownListItem.vue';
import PopupCustomFeed from './PopupCustomFeed.vue';
import PopupCustomListItem from './PopupCustomListItem.vue';
import PopupMenuTheme from './PopupMenuTheme.vue';
import PreferencesDefault from './PreferencesDefault.vue';
import PreferencesStyled from './PreferencesStyled.vue';
import ToastAutoDismiss from './ToastAutoDismiss.vue';
import ToastBasic from './ToastBasic.vue';
import ToastCustom from './ToastCustom.vue';
import ToastThemed from './ToastThemed.vue';

// Every demo, in catalog order. The catalog page, the routes, and each page's
// header all come from this list.

export type Example = {
  path: string;
  title: string;
  description: string;
  /** Source file under src/, linked from the page header. */
  file: string;
  component: Component;
};

export type ExampleSection = {
  title: string;
  examples: Example[];
};

export const catalog: ExampleSection[] = [
  {
    title: 'Inbox',
    examples: [
      { path: '/examples/inbox', title: 'Default', description: 'The inbox with no configuration.', file: 'InboxDefault.vue', component: InboxDefault },
      { path: '/examples/inbox-custom-feed', title: 'Feeds', description: 'Four feeds with their own icons, each filtered by message tags.', file: 'InboxCustomFeed.vue', component: InboxCustomFeed },
      { path: '/examples/inbox-custom-tabs', title: 'Tabs', description: 'One feed split into All, Unread, Read, Important, and Archived tabs.', file: 'InboxCustomTabs.vue', component: InboxCustomTabs },
      { path: '/examples/inbox-custom-height', title: 'Height', description: 'An inbox capped at half the window height. The list scrolls inside it.', file: 'CustomHeight.vue', component: CustomHeight },
      { path: '/examples/inbox-theme', title: 'Theme', description: 'A custom font and purple accent across the header, tabs, and messages.', file: 'InboxTheme.vue', component: InboxTheme },
      { path: '/examples/inbox-styles', title: 'Action styles', description: 'Filled, outlined, and link actions, side by side under three themes.', file: 'InboxStyles.vue', component: InboxStyles },
      { path: '/examples/inbox-header', title: 'Custom header', description: 'Your own header, driven by the selected feed and tab.', file: 'CustomHeader.vue', component: CustomHeader },
      { path: '/examples/inbox-list-item', title: 'Custom list item', description: 'Render each message with your own component.', file: 'CustomListItems.vue', component: CustomListItems },
      { path: '/examples/inbox-actions', title: 'Message events', description: 'Handle message clicks, action clicks, and long presses.', file: 'InboxActions.vue', component: InboxActions },
      { path: '/examples/markdown', title: 'Markdown', description: 'Render message previews as Markdown in a custom list item.', file: 'MarkdownListItem.vue', component: MarkdownListItem },
      { path: '/examples/element-ref', title: 'Element ref', description: 'Call methods on the underlying inbox element through a template ref.', file: 'ElementRef.vue', component: ElementRef },
    ],
  },
  {
    title: 'Popup menu',
    examples: [
      { path: '/examples/inbox-popup-menu', title: 'Default', description: 'A bell button that opens the inbox in a popup.', file: 'InboxPopupMenuDefault.vue', component: InboxPopupMenuDefault },
      { path: '/examples/inbox-popup-menu-custom-feed', title: 'Feeds', description: 'The same four feeds as the inbox example, inside the popup.', file: 'PopupCustomFeed.vue', component: PopupCustomFeed },
      { path: '/examples/inbox-popup-menu-button', title: 'Custom button', description: 'Your own trigger button, showing the unread count.', file: 'CustomMenuButton.vue', component: CustomMenuButton },
      { path: '/examples/inbox-popup-list-item', title: 'Custom list item', description: 'Render each message in the popup with your own component.', file: 'PopupCustomListItem.vue', component: PopupCustomListItem },
      { path: '/examples/inbox-popup-menu-theme', title: 'Theme', description: 'The same theme on the popup, its button, and its feeds.', file: 'PopupMenuTheme.vue', component: PopupMenuTheme },
      { path: '/examples/inbox-popup-everything-else', title: 'Custom states', description: 'Your own loading, empty, error, and "load more" states in the popup.', file: 'CustomOther.vue', component: CustomOther },
      { path: '/examples/alignment', title: 'Alignment', description: 'Position and size the popup relative to its button.', file: 'Alignment.vue', component: Alignment },
    ],
  },
  {
    title: 'Toast',
    examples: [
      { path: '/examples/toast-basic', title: 'Default', description: 'Show a toast with the default look.', file: 'ToastBasic.vue', component: ToastBasic },
      { path: '/examples/toast-themed', title: 'Theme', description: 'Toasts with a custom font, colors, and icon.', file: 'ToastThemed.vue', component: ToastThemed },
      { path: '/examples/toast-custom', title: 'Custom toast', description: 'Render each toast with your own component and buttons.', file: 'ToastCustom.vue', component: ToastCustom },
      { path: '/examples/toast-auto-dismiss', title: 'Auto-dismiss', description: 'Toasts that close on a timer, paused while you hover.', file: 'ToastAutoDismiss.vue', component: ToastAutoDismiss },
    ],
  },
  {
    title: 'Preferences',
    examples: [
      { path: '/examples/preferences', title: 'Default', description: 'Let users choose which messages they get, and on which channels.', file: 'PreferencesDefault.vue', component: PreferencesDefault },
      { path: '/examples/preferences-styled', title: 'Theme', description: 'A custom font and purple accent, with light and dark variants that follow the system theme.', file: 'PreferencesStyled.vue', component: PreferencesStyled },
    ],
  },
  {
    title: 'Hooks',
    examples: [
      { path: '/examples/hooks', title: 'Hooks only', description: 'Build your own UI from the inbox and preferences hooks, without Courier components.', file: 'Hooks.vue', component: Hooks },
    ],
  },
];

export const examples = catalog.flatMap(section => section.examples);

export const sourceUrl = (file: string) =>
  `https://github.com/trycourier/courier-web/blob/main/examples/vue/src/${file}`;
