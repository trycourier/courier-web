# Courier Vue example

Every component in [`@trycourier/courier-vue`](../../@trycourier/courier-vue/) (inbox, popup menu, toast, and preferences) in one Vue 3 and Vite app, built from this repo's SDK source. It has the same pages as the [React example](../react-latest/). Each page shows one feature and links to its source file.

Starting your own app? Install `@trycourier/courier-vue` from npm, and mint tokens on your server.

Docs: [Vue SDK reference](https://www.courier.com/docs/sdk-libraries/courier-vue-web) · [Add an inbox](https://www.courier.com/docs/in-app/add-an-inbox?lang=Vue) · [Add toasts](https://www.courier.com/docs/in-app/add-toasts?lang=Vue) · [Add a preference center](https://www.courier.com/docs/in-app/add-a-preference-center?lang=Vue) · [All examples](../README.md)

## Run it

From the repo root, install dependencies and build the SDK packages:

```bash
yarn install
yarn build-packages
```

This example reads its `.env` from `examples/web-js`, shared with the web-js and Angular examples. Copy the env file, then add a user ID and a JWT for that user ([get a JWT](#get-a-jwt)):

```bash
cp examples/web-js/.env.example examples/web-js/.env
```

Start the dev server and open [localhost:5173](http://localhost:5173):

```bash
yarn workspace vue dev
```

Edits to the app hot-reload. After you change SDK source under `@trycourier/`, restart the dev server. Without a user ID and JWT, every page still renders, with a notice at the top and no messages.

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
yarn workspace vue build
```
