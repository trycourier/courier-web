---
name: run-tests
description: Run the @trycourier package test suites (the "🧪 Run Tests" launch config) — all packages at once or a single package. Use when asked to run tests, verify a change is covered, or reproduce a CI test failure locally for courier-js, courier-ui-inbox, courier-ui-toast, courier-ui-preferences, courier-react, courier-react-17, courier-vue, or courier-angular.
---

# Run tests

This is the headless equivalent of the **🧪 Run Tests** VSCode launch config.

## Run all suites

From the repo root, after `yarn build-packages` (see below):

```bash
yarn test:all
```

This runs each package's `test` script concurrently: courier-js, courier-ui-inbox, courier-react, courier-react-17, courier-vue, courier-angular, courier-ui-toast, and courier-ui-preferences. It passes from a clean checkout with no credentials; the live-API suites skip themselves (see [Credentials](#credentials)).

## Run one package

```bash
yarn workspace @trycourier/courier-ui-inbox run test
```

Available test targets:

- `@trycourier/courier-js`
- `@trycourier/courier-ui-inbox`
- `@trycourier/courier-ui-toast`
- `@trycourier/courier-ui-preferences`
- `@trycourier/courier-react`
- `@trycourier/courier-react-17`
- `@trycourier/courier-vue` (Vitest; the rest are Jest)
- `@trycourier/courier-angular`

## Run a single test file or pattern

Pass a filename pattern after `--`:

```bash
yarn workspace @trycourier/courier-ui-inbox run test -- info-state-style-scoping
```

## Credentials

Most suites run against jsdom and need nothing. A few call the live Courier API as a test user:

| Package | Live suites |
| --- | --- |
| courier-js | the `*-client` suites, plus `send-e2e` |
| courier-react | `hooks/use-courier` |
| courier-vue | `hooks/use-courier` |
| courier-angular | `courier.service` |

They read their credentials from **`.env.test` at the repo root**. Copy `.env.test.example` there and fill it in. Variables already set in the environment win over the file, which is how CI supplies them from secrets.

Without `USER_ID`, `JWT` and the four endpoint URLs, each live suite skips itself with one placeholder test that names the missing variables. `send-e2e` has its own `COURIER_E2E_*` variables and skips on its own when they are unset. CI sets `COURIER_TEST_REQUIRE_LIVE=true` wherever the secrets are available, which turns the skip back into a failure; set it locally to check that your `.env.test` is complete.

## Important: build dependencies first

Several suites import sibling packages by their **built** output. If you see:

```
Cannot find module '@trycourier/courier-js' from 'src/datastore/inbox-datastore.ts'
```

the dependency package hasn't been built. Build it (or all packages) before running tests:

```bash
yarn workspace @trycourier/courier-js run build
# or, for a clean full reset, see the sync-packages skill:
yarn build-packages
```

See the [sync-packages](../sync-packages/SKILL.md) skill for details.

## Notes

- Run from the repo root with `yarn@1` (classic).
- `courier-ui-core` and `courier-react-components` have no tests (their `test` scripts are no-ops). Exercise core's components through `courier-ui-inbox` tests instead.
