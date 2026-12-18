# Courier web SDK examples

Runnable example apps for Courier's in-app notification SDKs: a notification inbox, a popup menu with a bell button, toast notifications, and a preference center. There's one app per framework (React, React 17, Vue, Angular, Next.js, and plain web components), and each one gives every main feature its own page, so you can compare the same feature across frameworks.

Every page links to its source file, and every app signs in with a user ID and a JWT you mint with your Courier API key.

## Pick an example

| Example | Framework | SDK package | Install in your app |
|---|---|---|---|
| [`react-latest`](react-latest/) | React 19 + Vite | [`@trycourier/courier-react`](../@trycourier/courier-react/) | `npm install @trycourier/courier-react` |
| [`next-latest`](next-latest/) | Next.js 16 App Router | [`@trycourier/courier-react`](../@trycourier/courier-react/) | `npm install @trycourier/courier-react` |
| [`react-17`](react-17/) | React 17 + Vite | [`@trycourier/courier-react-17`](../@trycourier/courier-react-17/) | `npm install @trycourier/courier-react-17` |
| [`vue`](vue/) | Vue 3 + Vite | [`@trycourier/courier-vue`](../@trycourier/courier-vue/) | `npm install @trycourier/courier-vue` |
| [`angular`](angular/) | Angular 19 + Vite | [`@trycourier/courier-angular`](../@trycourier/courier-angular/) | `npm install @trycourier/courier-angular` |
| [`web-js`](web-js/) | Plain HTML, no framework | [`@trycourier/courier-ui-inbox`](../@trycourier/courier-ui-inbox/), [`@trycourier/courier-ui-toast`](../@trycourier/courier-ui-toast/), and [`@trycourier/courier-ui-preferences`](../@trycourier/courier-ui-preferences/) | `npm install @trycourier/courier-ui-inbox` (toast and preferences install the same way) |

Use `@trycourier/courier-react` on React 18 and later, and `@trycourier/courier-react-17` only on React 17.

## Run an example

The examples build against this repo's SDK source, so you run them from a clone of the repo.

1. Install dependencies and build the SDK packages from the repo root:

   ```bash
   yarn install
   yarn build-packages
   ```

2. Copy the env file for the example you picked. React and React 17 each have their own, Vue and Angular share the web components one, and Next.js reads `.env.local`:

   ```bash
   # React (use react-17 for React 17)
   cp examples/react-latest/.env.example examples/react-latest/.env
   # Vue, Angular, and web components
   cp examples/web-js/.env.example examples/web-js/.env
   # Next.js
   cp examples/next-latest/.env.example examples/next-latest/.env.local
   ```

   Then set a user ID and a JWT for that user in it: `VITE_USER_ID` and `VITE_JWT`, or `NEXT_PUBLIC_USER_ID` and `NEXT_PUBLIC_JWT` for Next.js. [Get a JWT](react-latest/README.md#get-a-jwt) shows the token request.

3. Start the dev server, swapping `react-latest` for the folder you picked:

   ```bash
   yarn workspace react-latest dev
   ```

   Open [localhost:5173](http://localhost:5173), or [localhost:3000](http://localhost:3000) for Next.js. Without credentials every page still renders, with a notice at the top and no messages.

Starting a new app instead? The [React quickstart](https://github.com/trycourier/courier-react-quickstart) installs the SDK from npm and mints tokens on a server.

## What each example shows

The React, React 17, Vue, Angular, and Next.js apps have the same 25 pages.
### Inbox

| Example | What it shows | Source |
|---|---|---|
| Default | The inbox with no configuration. | [React](react-latest/src/InboxDefault.tsx) · [React 17](react-17/src/InboxDefault.tsx) · [Vue](vue/src/InboxDefault.vue) · [Angular](angular/src/app/pages/inbox-default.component.ts) · [Next.js](next-latest/src/app/examples/inbox/page.tsx) |
| Feeds | Four feeds with their own icons, each filtered by message tags. | [React](react-latest/src/InboxCustomFeed.tsx) · [React 17](react-17/src/InboxCustomFeed.tsx) · [Vue](vue/src/InboxCustomFeed.vue) · [Angular](angular/src/app/pages/inbox-custom-feed.component.ts) · [Next.js](next-latest/src/app/examples/inbox-custom-feed/page.tsx) |
| Tabs | One feed split into All, Unread, Read, Important, and Archived tabs. | [React](react-latest/src/InboxCustomTabs.tsx) · [React 17](react-17/src/InboxCustomTabs.tsx) · [Vue](vue/src/InboxCustomTabs.vue) · [Angular](angular/src/app/pages/inbox-custom-tabs.component.ts) · [Next.js](next-latest/src/app/examples/inbox-custom-tabs/page.tsx) |
| Height | An inbox capped at half the window height. The list scrolls inside it. | [React](react-latest/src/CustomHeight.tsx) · [React 17](react-17/src/CustomHeight.tsx) · [Vue](vue/src/CustomHeight.vue) · [Angular](angular/src/app/pages/custom-height.component.ts) · [Next.js](next-latest/src/app/examples/inbox-custom-height/page.tsx) |
| Theme | A custom font and purple accent across the header, tabs, and messages. | [React](react-latest/src/InboxTheme.tsx) · [React 17](react-17/src/InboxTheme.tsx) · [Vue](vue/src/InboxTheme.vue) · [Angular](angular/src/app/pages/inbox-theme.component.ts) · [Next.js](next-latest/src/app/examples/inbox-theme/page.tsx) |
| Action styles | Filled, outlined, and link actions, side by side under three themes. | [React](react-latest/src/InboxStyles.tsx) · [React 17](react-17/src/InboxStyles.tsx) · [Vue](vue/src/InboxStyles.vue) · [Angular](angular/src/app/pages/inbox-styles.component.ts) · [Next.js](next-latest/src/app/examples/inbox-styles/page.tsx) |
| Custom header | Your own header, driven by the selected feed and tab. | [React](react-latest/src/CustomHeader.tsx) · [React 17](react-17/src/CustomHeader.tsx) · [Vue](vue/src/CustomHeader.vue) · [Angular](angular/src/app/pages/custom-header.component.ts) · [Next.js](next-latest/src/app/examples/inbox-header/page.tsx) |
| Custom list item | Render each message with your own component. | [React](react-latest/src/CustomListItems.tsx) · [React 17](react-17/src/CustomListItems.tsx) · [Vue](vue/src/CustomListItems.vue) · [Angular](angular/src/app/pages/custom-list-items.component.ts) · [Next.js](next-latest/src/app/examples/inbox-list-item/page.tsx) |
| Message events | Handle message clicks, action clicks, and long presses. | [React](react-latest/src/InboxActions.tsx) · [React 17](react-17/src/InboxActions.tsx) · [Vue](vue/src/InboxActions.vue) · [Angular](angular/src/app/pages/inbox-actions.component.ts) · [Next.js](next-latest/src/app/examples/inbox-actions/page.tsx) |
| Markdown | Render message previews as Markdown in a custom list item. | [React](react-latest/src/MarkdownListItem.tsx) · [React 17](react-17/src/MarkdownListItem.tsx) · [Vue](vue/src/MarkdownListItem.vue) · [Angular](angular/src/app/pages/markdown-list-item.component.ts) · [Next.js](next-latest/src/app/examples/markdown/page.tsx) |
| Element ref | Call methods on the underlying inbox element directly. | [React](react-latest/src/ElementRef.tsx) · [React 17](react-17/src/ElementRef.tsx) · [Vue](vue/src/ElementRef.vue) · [Angular](angular/src/app/pages/element-ref.component.ts) · [Next.js](next-latest/src/app/examples/element-ref/page.tsx) |

### Popup menu

| Example | What it shows | Source |
|---|---|---|
| Default | A bell button that opens the inbox in a popup. | [React](react-latest/src/InboxPopupMenuDefault.tsx) · [React 17](react-17/src/InboxPopupMenuDefault.tsx) · [Vue](vue/src/InboxPopupMenuDefault.vue) · [Angular](angular/src/app/pages/inbox-popup-menu-default.component.ts) · [Next.js](next-latest/src/app/examples/inbox-popup-menu/page.tsx) |
| Feeds | The same four feeds as the inbox example, inside the popup. | [React](react-latest/src/PopupCustomFeed.tsx) · [React 17](react-17/src/PopupCustomFeed.tsx) · [Vue](vue/src/PopupCustomFeed.vue) · [Angular](angular/src/app/pages/popup-custom-feed.component.ts) · [Next.js](next-latest/src/app/examples/inbox-popup-menu-custom-feed/page.tsx) |
| Custom button | Your own trigger button, showing the unread count. | [React](react-latest/src/CustomMenuButton.tsx) · [React 17](react-17/src/CustomMenuButton.tsx) · [Vue](vue/src/CustomMenuButton.vue) · [Angular](angular/src/app/pages/custom-menu-button.component.ts) · [Next.js](next-latest/src/app/examples/inbox-popup-menu-button/page.tsx) |
| Custom list item | Render each message in the popup with your own component. | [React](react-latest/src/PopupCustomListItem.tsx) · [React 17](react-17/src/PopupCustomListItem.tsx) · [Vue](vue/src/PopupCustomListItem.vue) · [Angular](angular/src/app/pages/popup-custom-list-item.component.ts) · [Next.js](next-latest/src/app/examples/inbox-popup-list-item/page.tsx) |
| Theme | The same theme on the popup, its button, and its feeds. | [React](react-latest/src/PopupMenuTheme.tsx) · [React 17](react-17/src/PopupMenuTheme.tsx) · [Vue](vue/src/PopupMenuTheme.vue) · [Angular](angular/src/app/pages/popup-menu-theme.component.ts) · [Next.js](next-latest/src/app/examples/inbox-popup-menu-theme/page.tsx) |
| Custom states | Your own loading, empty, error, and "load more" states in the popup. | [React](react-latest/src/CustomOther.tsx) · [React 17](react-17/src/CustomOther.tsx) · [Vue](vue/src/CustomOther.vue) · [Angular](angular/src/app/pages/custom-other.component.ts) · [Next.js](next-latest/src/app/examples/inbox-popup-everything-else/page.tsx) |
| Alignment | Position and size the popup relative to its button. | [React](react-latest/src/Alignment.tsx) · [React 17](react-17/src/Alignment.tsx) · [Vue](vue/src/Alignment.vue) · [Angular](angular/src/app/pages/alignment.component.ts) · [Next.js](next-latest/src/app/examples/alignment/page.tsx) |

### Toast

| Example | What it shows | Source |
|---|---|---|
| Default | Show a toast with the default look. | [React](react-latest/src/ToastBasic.tsx) · [React 17](react-17/src/ToastBasic.tsx) · [Vue](vue/src/ToastBasic.vue) · [Angular](angular/src/app/pages/toast-basic.component.ts) · [Next.js](next-latest/src/app/examples/toast-basic/page.tsx) |
| Theme | Toasts with a custom font, colors, and icon. | [React](react-latest/src/ToastThemed.tsx) · [React 17](react-17/src/ToastThemed.tsx) · [Vue](vue/src/ToastThemed.vue) · [Angular](angular/src/app/pages/toast-themed.component.ts) · [Next.js](next-latest/src/app/examples/toast-themed/page.tsx) |
| Custom toast | Render each toast with your own component and buttons. | [React](react-latest/src/ToastCustom.tsx) · [React 17](react-17/src/ToastCustom.tsx) · [Vue](vue/src/ToastCustom.vue) · [Angular](angular/src/app/pages/toast-custom.component.ts) · [Next.js](next-latest/src/app/examples/toast-custom/page.tsx) |
| Auto-dismiss | Toasts that close on a timer, paused while you hover. | [React](react-latest/src/ToastAutoDismiss.tsx) · [React 17](react-17/src/ToastAutoDismiss.tsx) · [Vue](vue/src/ToastAutoDismiss.vue) · [Angular](angular/src/app/pages/toast-auto-dismiss.component.ts) · [Next.js](next-latest/src/app/examples/toast-auto-dismiss/page.tsx) |

### Preferences

| Example | What it shows | Source |
|---|---|---|
| Default | Let users choose which messages they get, and on which channels. | [React](react-latest/src/PreferencesDefault.tsx) · [React 17](react-17/src/PreferencesDefault.tsx) · [Vue](vue/src/PreferencesDefault.vue) · [Angular](angular/src/app/pages/preferences-default.component.ts) · [Next.js](next-latest/src/app/examples/preferences/page.tsx) |
| Theme | A custom font and purple accent, with light and dark variants that follow the system theme. | [React](react-latest/src/PreferencesStyled.tsx) · [React 17](react-17/src/PreferencesStyled.tsx) · [Vue](vue/src/PreferencesStyled.vue) · [Angular](angular/src/app/pages/preferences-styled.component.ts) · [Next.js](next-latest/src/app/examples/preferences-styled/page.tsx) |

### Hooks

| Example | What it shows | Source |
|---|---|---|
| Hooks only | Build your own UI from the inbox and preferences hooks, without Courier components. | [React](react-latest/src/Hooks.tsx) · [React 17](react-17/src/Hooks.tsx) · [Vue](vue/src/Hooks.vue) · [Angular](angular/src/app/pages/hooks.component.ts) · [Next.js](next-latest/src/app/examples/hooks/page.tsx) |

### Web components

The [`web-js`](web-js/) example covers the same components on plain HTML pages, with a few pages of its own for setting themes as attributes and listening to inbox data without a component.

| Example | What it shows | Page |
|---|---|---|
| Inbox: Default | The inbox with no configuration. Message clicks are logged to the console. | [inbox-basic.html](web-js/examples/inbox-basic.html) |
| Inbox: Feeds | Feeds with their own icons, each filtered by message tags. | [inbox-custom-feed.html](web-js/examples/inbox-custom-feed.html) |
| Inbox: Tabs | One feed split into All, Unread, Read, Important, and Archived tabs. | [inbox-custom-tabs.html](web-js/examples/inbox-custom-tabs.html) |
| Inbox: Height | An inbox capped at half the window height. The list scrolls inside it. | [inbox-custom-height.html](web-js/examples/inbox-custom-height.html) |
| Inbox: Theme in attributes | Light and dark themes set as JSON in the light-theme and dark-theme attributes. | [inbox-theme-inline.html](web-js/examples/inbox-theme-inline.html) |
| Inbox: Theme in JavaScript | A custom font and purple accent, set with setLightTheme and setDarkTheme. | [inbox-theme-js.html](web-js/examples/inbox-theme-js.html) |
| Inbox: Custom header | Your own header, driven by the selected feed and tab. | [inbox-custom-header.html](web-js/examples/inbox-custom-header.html) |
| Inbox: Custom list item | Render each message with your own element. | [inbox-custom-list-item.html](web-js/examples/inbox-custom-list-item.html) |
| Inbox: Action styles | Filled, outlined, and link actions on sample messages. Works without signing in. | [inbox-styles.html](web-js/examples/inbox-styles.html) |
| Popup menu: Default | A bell button that opens the inbox in a popup. | [popup-basic.html](web-js/examples/popup-basic.html) |
| Popup menu: Feeds | Feeds with their own icons, inside the popup. | [popup-custom-feed.html](web-js/examples/popup-custom-feed.html) |
| Popup menu: Custom button | Your own trigger button, showing the unread count. | [popup-menu-custom-button.html](web-js/examples/popup-menu-custom-button.html) |
| Popup menu: Attributes | Alignment, size, and theme, all set as attributes. | [popup-menu-theme-attributes.html](web-js/examples/popup-menu-theme-attributes.html) |
| Popup menu: Theme in attributes | A light theme set as JSON in the light-theme attribute. | [popup-menu-theme-inline.html](web-js/examples/popup-menu-theme-inline.html) |
| Popup menu: Theme in JavaScript | The popup, its button, and its feeds themed with setLightTheme and setDarkTheme. | [popup-menu-theme-js.html](web-js/examples/popup-menu-theme-js.html) |
| Popup menu: Custom list item | Render each message in the popup with your own element. | [popup-custom-list-item.html](web-js/examples/popup-custom-list-item.html) |
| Popup menu: Custom states | Your own loading, empty, error, and "load more" states in the popup. | [popup-custom-states.html](web-js/examples/popup-custom-states.html) |
| Toast: Default | Show a toast with the default look. | [toast-basic.html](web-js/examples/toast-basic.html) |
| Toast: Theme | Toasts with a custom font, colors, and icon. | [toast-custom-theme.html](web-js/examples/toast-custom-theme.html) |
| Toast: Auto-dismiss | Toasts that close on a timer, paused while you hover. | [toast-auto-dismiss.html](web-js/examples/toast-auto-dismiss.html) |
| Preferences: Default | Let users choose which messages they get, and on which channels. | [preferences-basic.html](web-js/examples/preferences-basic.html) |
| Preferences: Theme | A custom font and purple accent, with light and dark variants that follow the system theme. | [preferences-styled.html](web-js/examples/preferences-styled.html) |
| Data: Datastore listener | Follow inbox events and the unread count in plain JavaScript, with no component. | [inbox-datastore-listener.html](web-js/examples/inbox-datastore-listener.html) |

## Docs

- [In-app notifications overview](https://www.courier.com/docs/in-app/overview)
- [Add an inbox](https://www.courier.com/docs/in-app/add-an-inbox), [add toasts](https://www.courier.com/docs/in-app/add-toasts), and [add a preference center](https://www.courier.com/docs/in-app/add-a-preference-center)
- SDK references: [React](https://www.courier.com/docs/sdk-libraries/courier-react-web), [Vue](https://www.courier.com/docs/sdk-libraries/courier-vue-web), [Angular](https://www.courier.com/docs/sdk-libraries/courier-angular-web), and [web components](https://www.courier.com/docs/sdk-libraries/courier-web-components)

