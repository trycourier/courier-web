// Every example page, in catalog order. The catalog page and each page's header come
// from this list.
export const catalog = [
  {
    title: 'Inbox',
    examples: [
      { name: 'inbox-basic', title: 'Default', description: 'The inbox with no configuration. Message clicks are logged to the console.' },
      { name: 'inbox-custom-feed', title: 'Feeds', description: 'Feeds with their own icons, each filtered by message tags.' },
      { name: 'inbox-custom-tabs', title: 'Tabs', description: 'One feed split into All, Unread, Read, Important, and Archived tabs.' },
      { name: 'inbox-custom-height', title: 'Height', description: 'An inbox capped at half the window height. The list scrolls inside it.' },
      { name: 'inbox-theme-inline', title: 'Theme in attributes', description: 'Light and dark themes set as JSON in the light-theme and dark-theme attributes.' },
      { name: 'inbox-theme-js', title: 'Theme in JavaScript', description: 'A custom font and purple accent, set with setLightTheme and setDarkTheme.' },
      { name: 'inbox-custom-header', title: 'Custom header', description: 'Your own header, driven by the selected feed and tab.' },
      { name: 'inbox-custom-list-item', title: 'Custom list item', description: 'Render each message with your own element.' },
      { name: 'inbox-styles', title: 'Action styles', description: 'Filled, outlined, and link actions on sample messages. Works without signing in.' },
    ],
  },
  {
    title: 'Popup menu',
    examples: [
      { name: 'popup-basic', title: 'Default', description: 'A bell button that opens the inbox in a popup.' },
      { name: 'popup-custom-feed', title: 'Feeds', description: 'Feeds with their own icons, inside the popup.' },
      { name: 'popup-menu-custom-button', title: 'Custom button', description: 'Your own trigger button, showing the unread count.' },
      { name: 'popup-menu-theme-attributes', title: 'Attributes', description: 'Alignment, size, and theme, all set as attributes.' },
      { name: 'popup-menu-theme-inline', title: 'Theme in attributes', description: 'A light theme set as JSON in the light-theme attribute.' },
      { name: 'popup-menu-theme-js', title: 'Theme in JavaScript', description: 'The popup, its button, and its feeds themed with setLightTheme and setDarkTheme.' },
      { name: 'popup-custom-list-item', title: 'Custom list item', description: 'Render each message in the popup with your own element.' },
      { name: 'popup-custom-states', title: 'Custom states', description: 'Your own loading, empty, error, and "load more" states in the popup.' },
    ],
  },
  {
    title: 'Toast',
    examples: [
      { name: 'toast-basic', title: 'Default', description: 'Show a toast with the default look.' },
      { name: 'toast-custom-theme', title: 'Theme', description: 'Toasts with a custom font, colors, and icon.' },
      { name: 'toast-auto-dismiss', title: 'Auto-dismiss', description: 'Toasts that close on a timer, paused while you hover.' },
    ],
  },
  {
    title: 'Preferences',
    examples: [
      { name: 'preferences-basic', title: 'Default', description: 'Let users choose which messages they get, and on which channels.' },
      { name: 'preferences-styled', title: 'Theme', description: 'A custom font and purple accent, with light and dark variants that follow the system theme.' },
    ],
  },
  {
    title: 'Data',
    examples: [
      { name: 'inbox-datastore-listener', title: 'Datastore listener', description: 'Follow inbox events and the unread count in plain JavaScript, with no component.' },
    ],
  },
];

export const examples = catalog.flatMap(section => section.examples);

export const pagePath = name => `/examples/${name}.html`;

export const sourceUrl = name =>
  `https://github.com/trycourier/courier-web/blob/main/examples/web-js/examples/${name}.html`;
