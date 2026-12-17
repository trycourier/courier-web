# Courier web components example

Every Courier web component (inbox, popup menu, toast, and preferences) on plain HTML pages, with no framework. Each page shows one feature and links to its source. The pages load this repo's SDK source through Vite.

Starting your own app? Install [`@trycourier/courier-ui-inbox`](../../@trycourier/courier-ui-inbox/), [`@trycourier/courier-ui-toast`](../../@trycourier/courier-ui-toast/), or [`@trycourier/courier-ui-preferences`](../../@trycourier/courier-ui-preferences/) from npm, and mint tokens on your server.

Docs: [Web Components SDK reference](https://www.courier.com/docs/sdk-libraries/courier-web-components) · [Add an inbox](https://www.courier.com/docs/in-app/add-an-inbox?lang=Web%20Components) · [Add toasts](https://www.courier.com/docs/in-app/add-toasts?lang=Web%20Components) · [Add a preference center](https://www.courier.com/docs/in-app/add-a-preference-center?lang=Web%20Components) · [All examples](../README.md)

## Run it

From the repo root, install dependencies:

```bash
yarn install
```

Copy the env file, then add a user ID and a JWT for that user ([get a JWT](#get-a-jwt)). The Vue and Angular examples read this file too:

```bash
cp examples/web-js/.env.example examples/web-js/.env
```

Start the dev server and open [localhost:5173](http://localhost:5173):

```bash
yarn workspace web-js dev
```

Edits to the pages reload the browser. After you change SDK source under `@trycourier/`, restart the dev server. Without a user ID and JWT, every page still renders, with a notice at the top and no messages.

## How it works

- Importing a package registers its elements: `<courier-inbox>`, `<courier-inbox-popup-menu>`, `<courier-toast>`, and `<courier-preferences>`.
- Every page loads [`src/page.js`](src/page.js) first. It signs in once with `Courier.shared.signIn` ([`src/courier.js`](src/courier.js)) and adds the page header from [`src/catalog.js`](src/catalog.js). In your app, sign in after your own login.
- Set simple options as attributes (`height`, `mode`, `light-theme`). Set everything else by calling methods on the element: `setFeeds`, `setHeader`, `setListItem`, `setLightTheme`, `onMessageClick`, and so on.

## Get a JWT

Copy an API key from your [Courier API keys page](https://app.courier.com/settings/api-keys) and export it:

```bash
export COURIER_API_KEY=YOUR_COURIER_API_KEY
```

Then mint a token for a test user. The scope names the user and what the token can do:

```bash
curl -X POST https://api.courier.com/auth/issue-token \
  -H "Authorization: Bearer $COURIER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "scope": "user_id:example-user inbox:read:messages inbox:write:events read:preferences write:preferences",
    "expires_in": "1 day"
  }'
```

Put `example-user` in `VITE_USER_ID` and the returned `token` in `VITE_JWT` in `examples/web-js/.env`, then restart the dev server. The "Not signed in" notice goes away. In your own app, mint tokens on your server, never in the browser.

## Send a test message

Send the user a message on the inbox channel, and it shows up on every inbox page:

```bash
curl -X POST https://api.courier.com/send \
  -H "Authorization: Bearer $COURIER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "message": {
      "to": { "user_id": "example-user" },
      "content": { "title": "Welcome to Courier", "body": "Your inbox is working." },
      "routing": { "method": "single", "channels": ["inbox"] }
    }
  }'
```

## EU workspaces

Set `VITE_COURIER_REGION=eu` in `examples/web-js/.env`, and mint the token from `https://api.eu.courier.com/auth/issue-token`. A US token won't work against EU hosts.

## Checks

```bash
yarn workspace web-js build
```
