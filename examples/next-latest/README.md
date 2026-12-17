# Courier Next.js example

Every component in [`@trycourier/courier-react`](../../@trycourier/courier-react/) (inbox, popup menu, toast, and preferences) in a Next.js 16 App Router app, built from this repo's SDK packages. It has the same pages as the [React example](../react-latest/). Each page shows one feature and links to its source file.

Starting your own app? Install `@trycourier/courier-react` from npm, and mint tokens in a route handler or server action.

Docs: [React SDK reference](https://www.courier.com/docs/sdk-libraries/courier-react-web) · [Add an inbox](https://www.courier.com/docs/in-app/add-an-inbox) · [Add toasts](https://www.courier.com/docs/in-app/add-toasts) · [Add a preference center](https://www.courier.com/docs/in-app/add-a-preference-center) · [All examples](../README.md)

## Run it

From the repo root, install dependencies and build the SDK packages:

```bash
yarn install
yarn build-packages
```

Copy the env file, then add a user ID and a JWT for that user ([get a JWT](#get-a-jwt)):

```bash
cp examples/next-latest/.env.example examples/next-latest/.env.local
```

Start the dev server and open [localhost:3000](http://localhost:3000):

```bash
yarn workspace next-latest dev
```

Edits to the app hot-reload. This app uses the built SDK packages, so after you change one under `@trycourier/`, run `yarn build-packages` again. Without a user ID and JWT, every page still renders, with a notice at the top and no messages.

## How it works with the App Router

- Courier components run in the browser, so every demo page starts with `'use client'`.
- The root layout renders a client `Shell` that signs in once with `useCourier().shared.signIn`, so the pages don't each sign in.
- `NEXT_PUBLIC_` variables are inlined at build time. Restart the dev server or rebuild after you change `.env.local`.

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

Put `example-user` in `NEXT_PUBLIC_USER_ID` and the returned `token` in `NEXT_PUBLIC_JWT` in `examples/next-latest/.env.local`, then restart the dev server. The "Not signed in" notice goes away. In your own app, mint tokens on your server, never in the browser.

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

Set `NEXT_PUBLIC_COURIER_REGION=eu` in `examples/next-latest/.env.local`, and mint the token from `https://api.eu.courier.com/auth/issue-token`. A US token won't work against EU hosts.

## Checks

```bash
yarn workspace next-latest build
yarn workspace next-latest lint
```

`/socket-reconnect` is an SDK regression check, not an example: it signs in three times with the same props, and the inbox shouldn't reload.
