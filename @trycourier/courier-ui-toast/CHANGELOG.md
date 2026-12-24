# @trycourier/courier-ui-toast

## 2.4.10

### Patch Changes

- Updated dependencies [[`4e1de9b`](https://github.com/trycourier/courier-web/commit/4e1de9b0005d9e450ec7ba115b742865bb938e19)]:
  - @trycourier/courier-ui-core@2.5.8

## 2.4.9

### Patch Changes

- Updated dependencies [[`66073b6`](https://github.com/trycourier/courier-web/commit/66073b6933a13ec8ce501900a2e5208c4b9ba764)]:
  - @trycourier/courier-ui-core@2.5.7

## 2.4.8

### Patch Changes

- Updated dependencies [[`464d36d`](https://github.com/trycourier/courier-web/commit/464d36deeef207bd3e16e8ad72170eae379b154d)]:
  - @trycourier/courier-js@3.7.5

## 2.4.7

### Patch Changes

- [#289](https://github.com/trycourier/courier-web/pull/289) [`ccca967`](https://github.com/trycourier/courier-web/commit/ccca96722d8504e42e79c2854d03208196a4cfd6) Thanks [@thomasschiavone](https://github.com/thomasschiavone)! - Fix dismissing a custom toast item when the toast also holds comment or text nodes, as Angular's content projection adds

- Updated dependencies [[`ccca967`](https://github.com/trycourier/courier-web/commit/ccca96722d8504e42e79c2854d03208196a4cfd6), [`ccca967`](https://github.com/trycourier/courier-web/commit/ccca96722d8504e42e79c2854d03208196a4cfd6)]:
  - @trycourier/courier-js@3.7.4
  - @trycourier/courier-ui-core@2.5.6

## 2.4.6

### Patch Changes

- Updated dependencies [[`7885125`](https://github.com/trycourier/courier-web/commit/7885125b2abc6f2f5443fa4517beca76f893ef23)]:
  - @trycourier/courier-ui-core@2.5.5

## 2.4.5

### Patch Changes

- [#286](https://github.com/trycourier/courier-web/pull/286) [`53e138a`](https://github.com/trycourier/courier-web/commit/53e138a148f21e1a86f24b817815c7751d08e5a1) Thanks [@gerjunior](https://github.com/gerjunior)! - Stop the inbox, toast and button custom elements from throwing `TypeError: Cannot read properties of undefined` when the browser constructs them without arguments, for example when a page or extension calls `cloneNode()` on a tree that contains them. Such an instance now stays inert: inserting it into the page or removing it is a no-op, and it no longer listens for system theme changes.

- Updated dependencies [[`53e138a`](https://github.com/trycourier/courier-web/commit/53e138a148f21e1a86f24b817815c7751d08e5a1)]:
  - @trycourier/courier-ui-core@2.5.4

## 2.4.4

### Patch Changes

- Updated dependencies [[`50c4a5c`](https://github.com/trycourier/courier-web/commit/50c4a5c01ffd6e08e6073a7995f8605f3110e4e2)]:
  - @trycourier/courier-js@3.7.3

## 2.4.3

### Patch Changes

- [#281](https://github.com/trycourier/courier-web/pull/281) [`762042f`](https://github.com/trycourier/courier-web/commit/762042f6e3c7a415083985ac456f0fdccd621fc0) Thanks [@mikemilla](https://github.com/mikemilla)! - Update the npm descriptions, keywords and homepage links, and the READMEs synced from the Courier docs. No code changes.

- Updated dependencies [[`762042f`](https://github.com/trycourier/courier-web/commit/762042f6e3c7a415083985ac456f0fdccd621fc0)]:
  - @trycourier/courier-js@3.7.2
  - @trycourier/courier-ui-core@2.5.3

## 2.4.2

### Patch Changes

- Updated dependencies [[`410d805`](https://github.com/trycourier/courier-web/commit/410d805457afb8a49cee0a06ffccbb95d374b8a8)]:
  - @trycourier/courier-ui-core@2.5.2
  - @trycourier/courier-js@3.7.1

## 2.4.1

### Patch Changes

- Updated dependencies [[`2beea83`](https://github.com/trycourier/courier-web/commit/2beea83def886d901ef70954b278f4701877a092)]:
  - @trycourier/courier-ui-core@2.5.1

## 2.4.0

### Minor Changes

- [#254](https://github.com/trycourier/courier-web/pull/254) [`e77b2f6`](https://github.com/trycourier/courier-web/commit/e77b2f6465ca1f1a02cb2862daa16db5ec9dc3a2) Thanks [@mikemilla](https://github.com/mikemilla)! - Name the action theme blocks after the styles they apply to

  The blocks were named for the look — `outlined` — while a template asks for the value —
  `secondary`. Anyone theming a row of actions had to hold a mapping in their head between what
  they sent and what they styled, and `tertiary` had no name of its own at all.

  The blocks are now `button`, `secondary`, `tertiary` and `link`, one per `action.style`, so a
  theme reads the same as the template that feeds it. `link` is unchanged; `outlined` becomes
  `secondary`; `button` and `tertiary` are new, having previously been unthemable and folded into
  the top level and the outlined block respectively.

  ```diff
    actions: {
      font: { family: 'Inter' },
  -   outlined: { border: '1px solid #E5E5E5' }
  +   secondary: { border: '1px solid #E5E5E5' }
    }
  ```

  The top level still applies to every action, and an action's own Elemental styling still wins
  over both. None of these keys has shipped to npm yet, so nothing in a released version breaks.

- [#250](https://github.com/trycourier/courier-web/pull/250) [`53396e7`](https://github.com/trycourier/courier-web/commit/53396e7c0484217b6a996b8768813f9703d4f053) Thanks [@mikemilla](https://github.com/mikemilla)! - Render the button style a message action asks for, track action clicks, and render markdown previews

  Inbox and toast actions now respect the styling their template configured. `style: "secondary"`
  or `"tertiary"` draws the action's colour as an outline instead of a fill, matching how the same
  action renders in email, and `style: "link"` renders as an inline link rather than a button. A
  filled and an outlined action in the same row sit at the same height. This needed the inbox query
  to ask for `style`, which it never did — that is why every action previously rendered filled.

  Action styling is themable through a new `actions` block on the inbox and toast list item themes,
  with `outlined` and `link` sub-blocks for the two other looks. A value set on the theme outranks
  the one the action carries, so an untouched theme renders what the template configured and a set
  one overrides it. The shipped default themes therefore no longer define `actions` at all — the
  defaults come from the button, per mode, so integrators reading
  `defaultLightTheme.inbox.list.item.actions` now get `undefined`.

  Clicking an action reports the click to Courier automatically, using the tracking id the action
  carries. `markActionAsClicked(action, messageId)` is exported for custom list item renderers.

  A message's title and preview are rendered as markdown — bold, italic, strikethrough, links,
  quotes and list markers — because the inbox channel serializes its preview through markdown.
  Plain text is unaffected.

### Patch Changes

- Updated dependencies [[`e77b2f6`](https://github.com/trycourier/courier-web/commit/e77b2f6465ca1f1a02cb2862daa16db5ec9dc3a2), [`e77b2f6`](https://github.com/trycourier/courier-web/commit/e77b2f6465ca1f1a02cb2862daa16db5ec9dc3a2), [`53396e7`](https://github.com/trycourier/courier-web/commit/53396e7c0484217b6a996b8768813f9703d4f053), [`e77b2f6`](https://github.com/trycourier/courier-web/commit/e77b2f6465ca1f1a02cb2862daa16db5ec9dc3a2), [`e77b2f6`](https://github.com/trycourier/courier-web/commit/e77b2f6465ca1f1a02cb2862daa16db5ec9dc3a2), [`e77b2f6`](https://github.com/trycourier/courier-web/commit/e77b2f6465ca1f1a02cb2862daa16db5ec9dc3a2), [`e77b2f6`](https://github.com/trycourier/courier-web/commit/e77b2f6465ca1f1a02cb2862daa16db5ec9dc3a2), [`e77b2f6`](https://github.com/trycourier/courier-web/commit/e77b2f6465ca1f1a02cb2862daa16db5ec9dc3a2), [`e77b2f6`](https://github.com/trycourier/courier-web/commit/e77b2f6465ca1f1a02cb2862daa16db5ec9dc3a2)]:
  - @trycourier/courier-ui-core@2.5.0
  - @trycourier/courier-js@3.7.0

## 2.3.0

### Minor Changes

- [#248](https://github.com/trycourier/courier-web/pull/248) [`10c5e71`](https://github.com/trycourier/courier-web/commit/10c5e716233ce5573f5d89cdd304a80f8186b6c7) Thanks [@mikemilla](https://github.com/mikemilla)! - Fix named imports under Node ESM. `import { useCourier } from "@trycourier/courier-react"` threw `Named export 'useCourier' not found` in Astro, SvelteKit, Nuxt, Remix, and plain `node --input-type=module`.

  Each package now declares an `exports` map, so an `import` resolves to `dist/index.mjs` and a `require` resolves to the bundle `main` already pointed at. Node only consults `main` and never `module`, which is why the ESM build was reachable from bundlers but not from a server.

  The CommonJS bundles also carry their re-exported names as plain assignments now (`output.externalLiveBindings: false`). Rollup emitted a live-binding getter, terser minified it into a form `cjs-module-lexer` cannot read, and Node saw 7 of `courier-react`'s 27 names and none of `courier-js`'s. That is 26 of 26 for `courier-react` and 28 for `courier-vue` after the change.

  `main`, `module`, and `types` are unchanged, and every `dist/` path that named a real file still resolves.

  **One behavior change.** An `exports` map does no filename-extension guessing, so an extensionless deep import into `dist/` no longer resolves:

  ```ts
  // before
  import type { CourierGetInboxMessagesQueryFilter } from "@trycourier/courier-js/dist/types/inbox";

  // after — the type is on the package's public surface
  import type { CourierGetInboxMessagesQueryFilter } from "@trycourier/courier-js";
  ```

  Import from the package root, which exports every published type. Adding the `.d.ts` extension also works.

### Patch Changes

- Updated dependencies [[`10c5e71`](https://github.com/trycourier/courier-web/commit/10c5e716233ce5573f5d89cdd304a80f8186b6c7)]:
  - @trycourier/courier-js@3.6.0
  - @trycourier/courier-ui-core@2.4.0

## 2.2.1

### Patch Changes

- Updated dependencies [[`021b922`](https://github.com/trycourier/courier-web/commit/021b922af93b1ec1893e4b310fc0ab607dcee76e)]:
  - @trycourier/courier-js@3.5.1
  - @trycourier/courier-ui-core@2.3.1

## 2.2.0

### Minor Changes

- [#242](https://github.com/trycourier/courier-web/pull/242) [`6cfcf8c`](https://github.com/trycourier/courier-web/commit/6cfcf8c1dba780d4fee306dbfa0aa7f3590720cf) Thanks [@mikemilla](https://github.com/mikemilla)! - Add `icon.visible` to the toast theme, for toasts that read better without a leading icon. A hidden icon is left out entirely rather than emptied, so the content row keeps no gap where it used to be.

  Toast titles now reserve room for the dismiss button that overhangs their top-right corner, instead of running underneath it.

## 2.1.12

### Patch Changes

- [#225](https://github.com/trycourier/courier-web/pull/225) [`b530bee`](https://github.com/trycourier/courier-web/commit/b530bee8b7820ee3313c29e20f8238e3dbba458b) Thanks [@mikemilla](https://github.com/mikemilla)! - Auto-dismiss now counts down only the toast on top of the stack. A burst of toasts used to run every countdown in parallel and expire together, so only the newest one was ever readable — toasts behind the top one now freeze mid-countdown, progress bar included, and pick up where they left off when they surface, draining the stack one at a time. Dismissed toasts also fade out with a slight shrink instead of blinking out in place.

## 2.1.11

### Patch Changes

- [#223](https://github.com/trycourier/courier-web/pull/223) [`ad996b3`](https://github.com/trycourier/courier-web/commit/ad996b35e1498f61565c864bc5be407db48bb90e) Thanks [@mikemilla](https://github.com/mikemilla)! - Toast hover-to-pause now covers the whole stack: a new toast arriving on top of a hovered one no longer resumes its countdown, toasts queued behind the top one stay frozen while it's being read, and custom toast items pause too.

## 2.1.10

### Patch Changes

- [#220](https://github.com/trycourier/courier-web/pull/220) [`70817ee`](https://github.com/trycourier/courier-web/commit/70817ee5f88ebbec3268d25e593d6214cde59fc5) Thanks [@mikemilla](https://github.com/mikemilla)! - Pause a toast's auto-dismiss countdown while the cursor is over it, and resume the countdown from where it left off when the cursor leaves. The visual progress bar pauses and resumes in sync.

## 2.1.9

### Patch Changes

- [#215](https://github.com/trycourier/courier-web/pull/215) [`1a895bb`](https://github.com/trycourier/courier-web/commit/1a895bbb472b9b71ab26f69c1d36e3d2d0c44e3f) Thanks [@mikemilla](https://github.com/mikemilla)! - Toast items now render a visible subtle border in dark mode (the previous default matched the background color, so no border appeared), and the dark-mode hover/active backgrounds are softer, matching the inbox list item's effective hover colors. Adds opaque dark-surface shades `gray[700]`/`gray[800]` to `CourierColors`.

- Updated dependencies [[`1a895bb`](https://github.com/trycourier/courier-web/commit/1a895bbb472b9b71ab26f69c1d36e3d2d0c44e3f)]:
  - @trycourier/courier-ui-core@2.3.0

## 2.1.8

### Patch Changes

- [#210](https://github.com/trycourier/courier-web/pull/210) [`2f1c0ea`](https://github.com/trycourier/courier-web/commit/2f1c0ea69744e5b94475a12704c0a69b63232343) Thanks [@mikemilla](https://github.com/mikemilla)! - Preferences: preview-data, draft mode, descriptions, and digest schedules (with DST handling); inbox preview support and "In-App" channel label fix; toast linear timing. Adds the supporting preview-data/draft preference and inbox API surface to courier-js.

- Updated dependencies [[`2f1c0ea`](https://github.com/trycourier/courier-web/commit/2f1c0ea69744e5b94475a12704c0a69b63232343)]:
  - @trycourier/courier-js@3.5.0

## 2.1.7

### Patch Changes

- [#196](https://github.com/trycourier/courier-web/pull/196) [`0fbf096`](https://github.com/trycourier/courier-web/commit/0fbf0962f961dd135e94d87be9177994315b5979) Thanks [@mikemilla](https://github.com/mikemilla)! - Scope all injected global CSS selectors to their component tags so they can no longer leak into and clobber host-app styles (C-18926).

  - **courier-ui-core**: the inbox empty/error state (`CourierInfoState`) was injecting a bare, global `.container` rule into the page; now scoped to `courier-info-state`. Also scoped the `.courier-checkbox*` and `.courier-radio*` selectors.
  - **courier-ui-toast**: renamed the generic global keyframes `show` / `hide` / `auto-dismiss` to `courier-toast-*` so they can't collide with a host app's `@keyframes`.
  - **courier-ui-preferences**: scoped all `.courier-*` class selectors (preferences root, section, topic, toggle, channel-routing, digest-schedule) to their component tags.

- Updated dependencies [[`0fbf096`](https://github.com/trycourier/courier-web/commit/0fbf0962f961dd135e94d87be9177994315b5979)]:
  - @trycourier/courier-ui-core@2.2.1

## 2.1.6

### Patch Changes

- Add Courier preferences support and align package documentation.

  - **courier-ui-preferences** (new package): web component for rendering and managing user notification preferences, with full theming support.
  - **courier-js**: add preference V2 client methods and brand/preference types.
  - **courier-ui-core**: add `courier-checkbox` and `courier-radio` components plus color/theme utilities used by preferences.
  - **courier-react-components / courier-react / courier-react-17**: add `CourierPreferences` React wrapper around the preferences web component.
  - All published packages: add READMEs that follow the shared SDK flow and set the npm `homepage` to courier.com.

- Updated dependencies []:
  - @trycourier/courier-js@3.4.0
  - @trycourier/courier-ui-core@2.2.0

## 2.1.5

### Patch Changes

- Updated dependencies [[`a7e923f`](https://github.com/trycourier/courier-web/commit/a7e923f37be0548c09704df84b90e9f02f7ee576)]:
  - @trycourier/courier-js@3.3.0
  - @trycourier/courier-ui-core@2.1.0

## 2.1.4

### Patch Changes

- Updated dependencies [[`07acd75`](https://github.com/trycourier/courier-web/commit/07acd755b97bb6082115f7f2437d1bb5d44129a2)]:
  - @trycourier/courier-js@3.2.0

## 2.1.3

### Patch Changes

- Updated dependencies [[`4fdef42`](https://github.com/trycourier/courier-web/commit/4fdef42cd19ec08977f02731cb7217c0238c9f06)]:
  - @trycourier/courier-js@3.1.3

## 2.1.2

### Patch Changes

- Updated dependencies [[`903f89b`](https://github.com/trycourier/courier-web/commit/903f89bc281b106bdb8df2797ad2ff1af5d4226f)]:
  - @trycourier/courier-js@3.1.2

## 2.1.1

### Patch Changes

- [#158](https://github.com/trycourier/courier-web/pull/158) [`7be3434`](https://github.com/trycourier/courier-web/commit/7be3434b784581ffc1866819d07b93d6c7c247fb) Thanks [@Gabrielgvl](https://github.com/Gabrielgvl)! - Add EU endpoint presets for Courier web SDK consumers.

- Updated dependencies [[`7be3434`](https://github.com/trycourier/courier-web/commit/7be3434b784581ffc1866819d07b93d6c7c247fb)]:
  - @trycourier/courier-js@3.1.1

## 2.1.0

### Minor Changes

- [#146](https://github.com/trycourier/courier-web/pull/146) [`a3bf046`](https://github.com/trycourier/courier-web/commit/a3bf046e66cc003bfc5e4d2fa8206a9330638335) Thanks [@mikemilla](https://github.com/mikemilla)! - GraphQL Preferences and Toast Crash fix

### Patch Changes

- Updated dependencies [[`a3bf046`](https://github.com/trycourier/courier-web/commit/a3bf046e66cc003bfc5e4d2fa8206a9330638335)]:
  - @trycourier/courier-js@3.1.0

## 2.0.0

### Major Changes

- [#135](https://github.com/trycourier/courier-web/pull/135) [`210a819`](https://github.com/trycourier/courier-web/commit/210a8191277212e97d26108b1434df48e70a8aa7) Thanks [@mikemilla](https://github.com/mikemilla)! - Updated architecture for Feed and Tab support for Inbox

### Patch Changes

- Updated dependencies [[`210a819`](https://github.com/trycourier/courier-web/commit/210a8191277212e97d26108b1434df48e70a8aa7), [`210a819`](https://github.com/trycourier/courier-web/commit/210a8191277212e97d26108b1434df48e70a8aa7)]:
  - @trycourier/courier-ui-core@2.0.0
  - @trycourier/courier-js@3.0.0

## 1.0.4

### Patch Changes

- Updated dependencies [[`1b99be2`](https://github.com/trycourier/courier-web/commit/1b99be223433bb05889abec2475a8df5387e8c63)]:
  - @trycourier/courier-js@2.1.3

## 1.0.3

### Patch Changes

- Updated dependencies [[`1b99be2`](https://github.com/trycourier/courier-web/commit/1b99be223433bb05889abec2475a8df5387e8c63)]:
  - @trycourier/courier-js@2.1.2

## 1.0.2

### Patch Changes

- [#126](https://github.com/trycourier/courier-web/pull/126) [`3d8e485`](https://github.com/trycourier/courier-web/commit/3d8e485193353c2755b94c92fec119a18149723b) Thanks [@danasilver](https://github.com/danasilver)! - Fix an unhandled promise rejection opening a real-time connection for toasts.

## 1.0.1

### Patch Changes

- [#122](https://github.com/trycourier/courier-web/pull/122) [`1baf251`](https://github.com/trycourier/courier-web/commit/1baf251523794771cfe6a86724b84ab1f69f79bd) Thanks [@danasilver](https://github.com/danasilver)! - Fix an issue where duplicate messages may appear when a message arrives in real-time.

- Updated dependencies [[`1baf251`](https://github.com/trycourier/courier-web/commit/1baf251523794771cfe6a86724b84ab1f69f79bd)]:
  - @trycourier/courier-js@2.1.1

## 1.0.0

### Major Changes

- [#106](https://github.com/trycourier/courier-web/pull/106) [`8a59e4c`](https://github.com/trycourier/courier-web/commit/8a59e4c847105a2149d855747106e502080d4cfd) Thanks [@danasilver](https://github.com/danasilver)! - Add toast components to the SDKs. Toasts are dismissible pop-up messages synced with Courier Inbox.

### Patch Changes

- Updated dependencies [[`fd04101`](https://github.com/trycourier/courier-web/commit/fd04101cf01444f33d66f2ece48725c28eb540a6)]:
  - @trycourier/courier-ui-core@1.0.14
