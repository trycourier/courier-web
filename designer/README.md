# Courier Inbox demo

The Next.js app behind [courier.com/inbox-demo](https://www.courier.com/inbox-demo). It renders the Courier web SDK components (Inbox, popup menu, toasts, preferences) from this monorepo's packages, sends test messages, and runs the SDK test page at `/inbox-demo/tests`.

## Run it locally

From the repository root:

```bash
yarn install
yarn build-packages
cp designer/.env.example designer/.env.local
```

Set `COURIER_AUTH_TOKEN` in `designer/.env.local` to a Courier API key from [Settings > API Keys](https://app.courier.com/settings/api-keys). The server routes use it to issue user JWTs and send test messages. `INTERNAL_API_ENVIRONMENTS` is optional and only needed to target non-public environments.

```bash
cd designer
yarn dev
```

Open [http://localhost:3000/inbox-demo](http://localhost:3000/inbox-demo). The app is served under the `/inbox-demo` base path, so `localhost:3000` on its own returns 404.

## API key override

Advanced mode (`?advanced=true`) and the tests page accept an API key that overrides the server's key for the current tab. It only applies to the environment it was saved for, and for a custom environment, only to the exact set of URLs. It is kept in `sessionStorage` and never written to the URL, so it stays out of browser history, shared links and analytics. Old links that still carry `?apiKey=` are cleaned up by an inline script that runs before Google Tag Manager (`app/lib/api-key-scrub.js`). On the demo page it also turns on advanced mode, so the link's key still applies. The browser's navigation timing entry still records the original URL, so treat any key that was ever put in a link as exposed and rotate it. If a saved key is rejected, the error screen offers to clear it.

## Checks

```bash
yarn test        # node --test, no network or credentials needed
yarn lint
yarn build
```
