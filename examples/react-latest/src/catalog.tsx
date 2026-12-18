import type { ReactNode } from 'react';
import Alignment from './Alignment';
import CustomHeader from './CustomHeader';
import CustomHeight from './CustomHeight';
import CustomListItems from './CustomListItems';
import CustomMenuButton from './CustomMenuButton';
import CustomOther from './CustomOther';
import ElementRef from './ElementRef';
import Hooks from './Hooks';
import InboxActions from './InboxActions';
import InboxCustomFeed from './InboxCustomFeed';
import InboxCustomTabs from './InboxCustomTabs';
import InboxDefault from './InboxDefault';
import InboxPopupMenuDefault from './InboxPopupMenuDefault';
import InboxStyles from './InboxStyles';
import InboxTheme from './InboxTheme';
import MarkdownListItem from './MarkdownListItem';
import PopupCustomFeed from './PopupCustomFeed';
import PopupCustomListItem from './PopupCustomListItem';
import PopupMenuTheme from './PopupMenuTheme';
import PreferencesDefault from './PreferencesDefault';
import PreferencesStyled from './PreferencesStyled';
import ToastAutoDismiss from './ToastAutoDismiss';
import ToastBasic from './ToastBasic';
import ToastCustom from './ToastCustom';
import ToastThemed from './ToastThemed';

// Every demo, in catalog order. The catalog page, the routes, and each page's
// header all come from this list.

export type Example = {
  path: string;
  title: string;
  description: string;
  /** Source file under src/, linked from the page header. */
  file: string;
  element: ReactNode;
};

export type ExampleSection = {
  title: string;
  examples: Example[];
};

export const catalog: ExampleSection[] = [
  {
    title: 'Inbox',
    examples: [
      { path: '/examples/inbox', title: 'Default', description: 'The inbox with no configuration.', file: 'InboxDefault.tsx', element: <InboxDefault /> },
      { path: '/examples/inbox-custom-feed', title: 'Feeds', description: 'Four feeds with their own icons, each filtered by message tags.', file: 'InboxCustomFeed.tsx', element: <InboxCustomFeed /> },
      { path: '/examples/inbox-custom-tabs', title: 'Tabs', description: 'One feed split into All, Unread, Read, Important, and Archived tabs.', file: 'InboxCustomTabs.tsx', element: <InboxCustomTabs /> },
      { path: '/examples/inbox-custom-height', title: 'Height', description: 'An inbox capped at half the window height. The list scrolls inside it.', file: 'CustomHeight.tsx', element: <CustomHeight /> },
      { path: '/examples/inbox-theme', title: 'Theme', description: 'A custom font and purple accent across the header, tabs, and messages.', file: 'InboxTheme.tsx', element: <InboxTheme /> },
      { path: '/examples/inbox-styles', title: 'Action styles', description: 'Filled, outlined, and link actions, side by side under three themes.', file: 'InboxStyles.tsx', element: <InboxStyles /> },
      { path: '/examples/inbox-header', title: 'Custom header', description: 'Your own header, driven by the selected feed and tab.', file: 'CustomHeader.tsx', element: <CustomHeader /> },
      { path: '/examples/inbox-list-item', title: 'Custom list item', description: 'Render each message with your own component.', file: 'CustomListItems.tsx', element: <CustomListItems /> },
      { path: '/examples/inbox-actions', title: 'Message events', description: 'Handle message clicks, action clicks, and long presses.', file: 'InboxActions.tsx', element: <InboxActions /> },
      { path: '/examples/markdown', title: 'Markdown', description: 'Render message previews as Markdown in a custom list item.', file: 'MarkdownListItem.tsx', element: <MarkdownListItem /> },
      { path: '/examples/element-ref', title: 'Element ref', description: 'Call methods on the underlying inbox element through a React ref.', file: 'ElementRef.tsx', element: <ElementRef /> },
    ],
  },
  {
    title: 'Popup menu',
    examples: [
      { path: '/examples/inbox-popup-menu', title: 'Default', description: 'A bell button that opens the inbox in a popup.', file: 'InboxPopupMenuDefault.tsx', element: <InboxPopupMenuDefault /> },
      { path: '/examples/inbox-popup-menu-custom-feed', title: 'Feeds', description: 'The same four feeds as the inbox example, inside the popup.', file: 'PopupCustomFeed.tsx', element: <PopupCustomFeed /> },
      { path: '/examples/inbox-popup-menu-button', title: 'Custom button', description: 'Your own trigger button, showing the unread count.', file: 'CustomMenuButton.tsx', element: <CustomMenuButton /> },
      { path: '/examples/inbox-popup-list-item', title: 'Custom list item', description: 'Render each message in the popup with your own component.', file: 'PopupCustomListItem.tsx', element: <PopupCustomListItem /> },
      { path: '/examples/inbox-popup-menu-theme', title: 'Theme', description: 'The same theme on the popup, its button, and its feeds.', file: 'PopupMenuTheme.tsx', element: <PopupMenuTheme /> },
      { path: '/examples/inbox-popup-everything-else', title: 'Custom states', description: 'Your own loading, empty, error, and "load more" states in the popup.', file: 'CustomOther.tsx', element: <CustomOther /> },
      { path: '/examples/alignment', title: 'Alignment', description: 'Position and size the popup relative to its button.', file: 'Alignment.tsx', element: <Alignment /> },
    ],
  },
  {
    title: 'Toast',
    examples: [
      { path: '/examples/toast-basic', title: 'Default', description: 'Show a toast with the default look.', file: 'ToastBasic.tsx', element: <ToastBasic /> },
      { path: '/examples/toast-themed', title: 'Theme', description: 'Toasts with a custom font, colors, and icon.', file: 'ToastThemed.tsx', element: <ToastThemed /> },
      { path: '/examples/toast-custom', title: 'Custom toast', description: 'Render each toast with your own component and buttons.', file: 'ToastCustom.tsx', element: <ToastCustom /> },
      { path: '/examples/toast-auto-dismiss', title: 'Auto-dismiss', description: 'Toasts that close on a timer, paused while you hover.', file: 'ToastAutoDismiss.tsx', element: <ToastAutoDismiss /> },
    ],
  },
  {
    title: 'Preferences',
    examples: [
      { path: '/examples/preferences', title: 'Default', description: 'Let users choose which messages they get, and on which channels.', file: 'PreferencesDefault.tsx', element: <PreferencesDefault /> },
      { path: '/examples/preferences-styled', title: 'Theme', description: 'A custom font and purple accent, with light and dark variants that follow the system theme.', file: 'PreferencesStyled.tsx', element: <PreferencesStyled /> },
    ],
  },
  {
    title: 'Hooks',
    examples: [
      { path: '/examples/hooks', title: 'Hooks only', description: 'Build your own UI from the inbox and preferences hooks, without Courier components.', file: 'Hooks.tsx', element: <Hooks /> },
    ],
  },
];

export const examples = catalog.flatMap(section => section.examples);

export const sourceUrl = (file: string) =>
  `https://github.com/trycourier/courier-web/blob/main/examples/react-latest/src/${file}`;
