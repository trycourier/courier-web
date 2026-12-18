// Every demo, in catalog order. The catalog page and each page's header come from
// this list. Each demo lives in src/app/examples/<name>/page.tsx.

export type Example = {
  path: string;
  title: string;
  description: string;
  /** Source file under src/, linked from the page header. */
  file: string;
};

export type ExampleSection = {
  title: string;
  examples: Example[];
};

export const catalog: ExampleSection[] = [
  {
    title: 'Inbox',
    examples: [
      { path: '/examples/inbox', title: 'Default', description: 'The inbox with no configuration.', file: 'app/examples/inbox/page.tsx' },
      { path: '/examples/inbox-custom-feed', title: 'Feeds', description: 'Four feeds with their own icons, each filtered by message tags.', file: 'app/examples/inbox-custom-feed/page.tsx' },
      { path: '/examples/inbox-custom-tabs', title: 'Tabs', description: 'One feed split into All, Unread, Read, Important, and Archived tabs.', file: 'app/examples/inbox-custom-tabs/page.tsx' },
      { path: '/examples/inbox-custom-height', title: 'Height', description: 'An inbox capped at half the window height. The list scrolls inside it.', file: 'app/examples/inbox-custom-height/page.tsx' },
      { path: '/examples/inbox-theme', title: 'Theme', description: 'A custom font and purple accent across the header, tabs, and messages.', file: 'app/examples/inbox-theme/page.tsx' },
      { path: '/examples/inbox-styles', title: 'Action styles', description: 'Filled, outlined, and link actions, side by side under three themes.', file: 'app/examples/inbox-styles/page.tsx' },
      { path: '/examples/inbox-header', title: 'Custom header', description: 'Your own header, driven by the selected feed and tab.', file: 'app/examples/inbox-header/page.tsx' },
      { path: '/examples/inbox-list-item', title: 'Custom list item', description: 'Render each message with your own component.', file: 'app/examples/inbox-list-item/page.tsx' },
      { path: '/examples/inbox-actions', title: 'Message events', description: 'Handle message clicks, action clicks, and long presses.', file: 'app/examples/inbox-actions/page.tsx' },
      { path: '/examples/markdown', title: 'Markdown', description: 'Render message previews as Markdown in a custom list item.', file: 'app/examples/markdown/page.tsx' },
      { path: '/examples/element-ref', title: 'Element ref', description: 'Call methods on the underlying inbox element through a React ref.', file: 'app/examples/element-ref/page.tsx' },
    ],
  },
  {
    title: 'Popup menu',
    examples: [
      { path: '/examples/inbox-popup-menu', title: 'Default', description: 'A bell button that opens the inbox in a popup.', file: 'app/examples/inbox-popup-menu/page.tsx' },
      { path: '/examples/inbox-popup-menu-custom-feed', title: 'Feeds', description: 'The same four feeds as the inbox example, inside the popup.', file: 'app/examples/inbox-popup-menu-custom-feed/page.tsx' },
      { path: '/examples/inbox-popup-menu-button', title: 'Custom button', description: 'Your own trigger button, showing the unread count.', file: 'app/examples/inbox-popup-menu-button/page.tsx' },
      { path: '/examples/inbox-popup-list-item', title: 'Custom list item', description: 'Render each message in the popup with your own component.', file: 'app/examples/inbox-popup-list-item/page.tsx' },
      { path: '/examples/inbox-popup-menu-theme', title: 'Theme', description: 'The same theme on the popup, its button, and its feeds.', file: 'app/examples/inbox-popup-menu-theme/page.tsx' },
      { path: '/examples/inbox-popup-everything-else', title: 'Custom states', description: 'Your own loading, empty, error, and "load more" states in the popup.', file: 'app/examples/inbox-popup-everything-else/page.tsx' },
      { path: '/examples/alignment', title: 'Alignment', description: 'Position and size the popup relative to its button.', file: 'app/examples/alignment/page.tsx' },
    ],
  },
  {
    title: 'Toast',
    examples: [
      { path: '/examples/toast-basic', title: 'Default', description: 'Show a toast with the default look.', file: 'app/examples/toast-basic/page.tsx' },
      { path: '/examples/toast-themed', title: 'Theme', description: 'Toasts with a custom font, colors, and icon.', file: 'app/examples/toast-themed/page.tsx' },
      { path: '/examples/toast-custom', title: 'Custom toast', description: 'Render each toast with your own component and buttons.', file: 'app/examples/toast-custom/page.tsx' },
      { path: '/examples/toast-auto-dismiss', title: 'Auto-dismiss', description: 'Toasts that close on a timer, paused while you hover.', file: 'app/examples/toast-auto-dismiss/page.tsx' },
    ],
  },
  {
    title: 'Preferences',
    examples: [
      { path: '/examples/preferences', title: 'Default', description: 'Let users choose which messages they get, and on which channels.', file: 'app/examples/preferences/page.tsx' },
      { path: '/examples/preferences-styled', title: 'Theme', description: 'A custom font and purple accent, with light and dark variants that follow the system theme.', file: 'app/examples/preferences-styled/page.tsx' },
    ],
  },
  {
    title: 'Hooks',
    examples: [
      { path: '/examples/hooks', title: 'Hooks only', description: 'Build your own UI from the inbox and preferences hooks, without Courier components.', file: 'app/examples/hooks/page.tsx' },
    ],
  },
];

export const examples = catalog.flatMap(section => section.examples);

export const sourceUrl = (file: string) =>
  `https://github.com/trycourier/courier-web/blob/main/examples/next-latest/src/${file}`;
