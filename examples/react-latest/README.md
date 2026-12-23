# Courier React example

Every component in [`@trycourier/courier-react`](../../@trycourier/courier-react/) (inbox, popup menu, toast, and preferences) in one Vite app, built from this repo's SDK source. Each page shows one feature and links to its source file.

Starting your own app? The [React quickstart](https://github.com/trycourier/courier-react-quickstart) installs the SDK from npm and mints tokens on a server.

Docs: [React SDK reference](https://www.courier.com/docs/sdk-libraries/courier-react-web) · [Add an inbox](https://www.courier.com/docs/in-app/add-an-inbox) · [Add toasts](https://www.courier.com/docs/in-app/add-toasts) · [Add a preference center](https://www.courier.com/docs/in-app/add-a-preference-center) · [All examples](../README.md)

## Run it

From the repo root, install dependencies and build the SDK packages:

```bash
yarn install
yarn build-packages
```

Copy the env file, then add a user ID and a JWT for that user ([get a JWT](#get-a-jwt)):

```bash
cp examples/react-latest/.env.example examples/react-latest/.env
```

Start the dev server and open [localhost:5173](http://localhost:5173):

```bash
yarn workspace react-latest dev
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

Put `example-user` in `VITE_USER_ID` and the returned `token` in `VITE_JWT` in `examples/react-latest/.env`, then restart the dev server. The "Not signed in" notice goes away. In your own app, mint tokens on your server, never in the browser.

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

Set `VITE_COURIER_REGION=eu` in `examples/react-latest/.env`, and mint the token from `https://api.eu.courier.com/auth/issue-token`. A US token won't work against EU hosts.

## Checks

```bash
yarn workspace react-latest build
yarn workspace react-latest lint
```

## Screenshot stages

The `/examples/photo-shoot/*` routes are 788×444 stages with built-in sample data, used for docs and site screenshots. They aren't in the catalog and don't need a signed-in user.
