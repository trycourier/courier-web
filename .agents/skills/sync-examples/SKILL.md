---
name: sync-examples
description: Keep the framework-SDK showcase example apps (react-latest, react-17, vue, angular, and next-latest) at feature parity — the same set of demo pages and routes, one per SDK. Use whenever you add, change, or remove a demo in one showcase example (a new route/page, a themed variant, a custom-renderer demo, etc.) so the change is mirrored across the others, or when auditing that the showcases are in sync.
---

# Keep the showcase examples in sync

A subset of `examples/*` are **framework-SDK showcases**: the same catalogue of inbox / popup-menu / toast / preferences / hooks demos, each built on that framework's native Courier SDK. They are meant to stay at **feature parity** — every demo that exists in one should exist in all, at the same route, demonstrating the same thing.

| Example         | SDK package                   | Router          | Render-prop form |
| --------------- | ----------------------------- | --------------- | ---------------- |
| `react-latest`  | `@trycourier/courier-react`    | react-router-dom | JSX |
| `react-17`      | `@trycourier/courier-react-17` | react-router-dom | JSX |
| `vue`           | `@trycourier/courier-vue`      | vue-router      | `h()` functions |
| `angular`       | `@trycourier/courier-angular`  | Angular router  | `<ng-template>` children |
| `next-latest`   | `@trycourier/courier-react`    | App Router (file-based) | JSX |

**`react-latest` is the source of truth.** It has the most complete catalogue. When syncing, diff against it: any route/page it has, the others should have too (translated to their framework).

> `web-js` (plain HTML pages on the web components) is NOT part of this parity contract. It has its own catalog in `src/catalog.js`. Port a demo there when the web components gain the feature, but don't force its structure to match.

Each showcase has the same skeleton:

| Piece | react-latest | vue | angular | next-latest |
| --- | --- | --- | --- | --- |
| Catalog (routes, titles, descriptions, source file) | `src/catalog.tsx` | `src/catalog.ts` | `src/app/catalog.ts` | `src/catalog.ts` |
| Sign-in, setup notice, page header | `src/Layout.tsx` | `src/Layout.vue` | `src/app/layout.component.ts` | `src/app/shell.tsx` |
| `.env` reading (`missingEnv`, `signInProps`, region) | `src/courier.ts` | `src/courier.ts` | `src/app/courier.ts` | `src/courier.ts` |
| Styles | `src/index.css` | `src/styles.css` | `src/styles.css` | `src/app/globals.css` |

The stylesheet is the same file in every showcase. Change it in `react-latest` and copy it to the others.

## The parity contract

1. **Same route paths.** Each showcase's catalog must list the identical set of paths as `react-latest/src/catalog.tsx`. The catalog drives the `Examples` index page, the routes, and each page's header (title, description, source link); the `Home` page is the entry point.
2. **Same demos.** Each route renders the framework-native equivalent of the same react-latest page — same feature, same copy (with the framework name swapped), same inline styling/intent.
3. **Same credentials wiring.** Authenticate with `VITE_USER_ID` / `VITE_JWT` (Vite) or `NEXT_PUBLIC_*` (Next). `vue` and `angular` read `examples/web-js/.env` through Vite's `envDir: ../web-js`; `react-latest` and `react-17` read their own `.env`; `next-latest` reads its `.env.local`. See [run-example-app](../run-example-app/SKILL.md#authentication--credentials). Every app renders signed out, with the setup notice, so a fresh clone works before any env file exists.

## Workflow: porting a change across showcases

When you add/change a demo in one showcase (usually `react-latest`):

1. **Capture the catalog entry + page.** Note the new entry in `catalog.tsx` (path, title, description, file) and read the page component fully.
2. **For each other showcase that ships its SDK**, create the equivalent page and add the same entry to its catalog. Apply the translation rules below.
3. **Keep sign-in in the layout.** Demo pages don't call `signIn`; the shared layout signs in once from `.env`.
4. **Build each touched showcase** (see Verify). Don't leave a showcase half-ported.
5. **Update the index.** [`examples/README.md`](../../../examples/README.md) lists every page with a source link per framework. Add, rename, or remove the matching row so search engines and coding agents land on a file that exists.

## React → Vue translation (`courier-react` → `courier-vue`)

`courier-vue` re-exports the **same names** as `courier-react` (components `CourierInbox` / `CourierInboxPopupMenu` / `CourierToast` / `CourierPreferences`, `useCourier`, all theme types & utilities, `defaultFeeds`, etc.). Only the import specifier changes. Then:

- **`useCourier()`** returns `{ shared, auth, inbox, toast, preferences }` where `auth`, `inbox`, `toast` are Vue `shallowRef`s. Use `.value` in `<script setup>` (`auth.value.signIn(...)`, `inbox.value.totalUnreadCount`); templates auto-unwrap (`{{ inbox.totalUnreadCount }}`). `shared` and `preferences` are plain objects.
- **Render props** (`renderHeader`, `renderListItem`, `renderEmptyState`, `renderLoadingState`, `renderErrorState`, `renderPaginationItem`, `renderMenuButton`, `renderToastItem`, `renderToastItemContent`) take a function returning a Vue node built with `h()` instead of JSX. Same factory-prop argument, same prop names.
- **Theme / feeds / channelLabels** are passed as plain objects — do **not** `JSON.stringify` (the component handles it): `<CourierInbox :light-theme="theme" mode="light" />`.
- **Element ref** (react-latest `ElementRef.tsx` reaches the underlying web component via a React ref): use a template ref to the component and call the exposed `getElement()`.
- **Idioms**: `useState`→`ref`; `useEffect(fn, [])`→`onMounted`; `useEffect(fn, [deps])`→`watch`; `react-router-dom` (`BrowserRouter`/`Routes`/`Route`/`Link`/`useNavigate`) → `vue-router` (`createRouter`/`createWebHistory`, `<router-link>`, `useRouter().push`). Pages are `<script setup lang="ts">` SFCs; `App.vue` renders `<router-view />`; routes live in `src/router.ts`.

## React → Angular (`courier-react` → `courier-angular`)

- **Components** are `<courier-inbox>`, `<courier-inbox-popup-menu>`, `<courier-toast>`, and `<courier-preferences>` from `@trycourier/courier-angular`, imported into a standalone component. Inputs take plain objects: `[lightTheme]="theme"`, `[feeds]="feeds"`.
- **Render props** become `<ng-template #name let-props>` children: `#header`, `#listItem`, `#emptyState`, `#loadingState`, `#errorState`, `#paginationItem`, `#menuButton`, `#toastItem`, `#toastItemContent`.
- **Events** are outputs: `(messageClick)`, `(messageActionClick)`, `(toastItemActionClick)`.
- **`useCourier()`** becomes `inject(CourierService)`: `auth$`, `inbox$`, `toast$` observables (wrap with `toSignal`), plus methods such as `readMessage` and `fetchNextPageOfMessages`.
- **Element ref**: the host element is the web component. Reach it with `@ViewChild(CourierInboxComponent, { read: ElementRef })`.
- **Markdown**: bind with `[innerHTML]`. Angular sanitizes it.

## React → Next.js (`next-latest`)

Each demo is `src/app/examples/<slug>/page.tsx` with `'use client'` at the top, and the same body as the React page. Swap `useNavigate` for `useRouter` from `next/navigation`, and import SVG icons from `@/icons` (strings) instead of `?raw`. Read env vars by full name (`process.env.NEXT_PUBLIC_USER_ID`), since Next inlines only those.

## React 18 → React 17 (`courier-react` → `courier-react-17`)

Nearly mechanical: swap the import specifier to `@trycourier/courier-react-17` and pin React 17-compatible deps. The component/hook API is identical; the only real difference is the SDK's internal render bridge (legacy `ReactDOM.render` vs `createRoot`), which is invisible to the example. Keep page code otherwise identical.

## Verify

```bash
# Route parity: every showcase's catalog lists the same paths.
diff <(grep -oE "path: '/examples[^']*'" examples/react-latest/src/catalog.tsx | sort) \
     <(grep -oE "path: '/examples[^']*'" examples/vue/src/catalog.ts | sort)

# Build, type-check, and lint the apps you touched (or all of them with no arguments):
./scripts/check-examples.sh react-latest vue

# Then load every catalog page in a browser and fail on console errors:
yarn test:examples --project react-latest --project vue
```

CI runs both on every pull request (`.github/workflows/examples.yml`).

If `@trycourier/*` modules fail to resolve, build the packages first — see [sync-packages](../sync-packages/SKILL.md).

## Related

- [add-example-app](../add-example-app/SKILL.md) — scaffolding & registering a brand-new example.
- [run-example-app](../run-example-app/SKILL.md) — running a showcase to eyeball parity.
