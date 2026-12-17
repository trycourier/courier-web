# Courier Angular example

Every component in [`@trycourier/courier-angular`](../../@trycourier/courier-angular/) (inbox, popup menu, toast, and preferences) in one Angular 19 app, served by Vite through [Analog's Angular plugin](https://analogjs.org/docs/packages/vite-plugin-angular/overview) and built from this repo's SDK source. It has the same pages as the [React example](../react-latest/). Each page shows one feature and links to its source file.

Starting your own app? Install `@trycourier/courier-angular` from npm, and mint tokens on your server.

Docs: [Angular SDK reference](https://www.courier.com/docs/sdk-libraries/courier-angular-web) · [Add an inbox](https://www.courier.com/docs/in-app/add-an-inbox?lang=Angular) · [Add toasts](https://www.courier.com/docs/in-app/add-toasts?lang=Angular) · [Add a preference center](https://www.courier.com/docs/in-app/add-a-preference-center?lang=Angular) · [All examples](../README.md)

## Run it

From the repo root, install dependencies and build the SDK packages:

```bash
yarn install
yarn build-packages
```

This example reads its `.env` from `examples/web-js`, shared with the web-js and Vue examples. Copy the env file, then add a user ID and a JWT for that user ([get a JWT](#get-a-jwt)):

```bash
cp examples/web-js/.env.example examples/web-js/.env
```

Start the dev server and open [localhost:5173](http://localhost:5173):

```bash
yarn workspace angular dev
```

Edits to the app hot-reload. After you change the web component packages under `@trycourier/`, restart the dev server. This app uses the built `@trycourier/courier-angular`, so after you change that package, run `yarn build-packages` again. Without a user ID and JWT, every page still renders, with a notice at the top and no messages.

## How the Angular SDK works

- Each component's host element is the Courier web component itself (`<courier-inbox>`, `<courier-toast>`, and so on), so `@ViewChild(..., { read: ElementRef })` gives you its methods.
- Custom renders are `<ng-template>` children named `#header`, `#listItem`, `#menuButton`, `#toastItem`, and so on. `let-props` holds what the template gets.
- `CourierService` signs users in, exposes `auth$`, `inbox$`, and `toast$`, and has the same actions as the React and Vue hooks.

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
yarn workspace angular build
yarn workspace angular typecheck
```
