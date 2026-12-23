# DESIGN.md

How the Courier UI kit looks and behaves, and the decisions the code doesn't make obvious. It covers the published UI packages: `courier-ui-core`, `courier-ui-inbox`, `courier-ui-toast`, `courier-ui-preferences`, and the React, Vue and Angular wrappers around them. Check new UI against it. The `designer/` app has its own UI stack and isn't covered here.

## Principles

These hold for all Courier UI SDKs, web and mobile. Every rule below follows from them, and where a rule is unclear, they decide.

1. **Good by default.** With no theme, every component looks finished in light and dark mode.
2. **Vanilla.** No brand voice of our own. On mobile, vanilla means the platform's default look, because iOS and Android ship their own UI kits. The web has no platform look to match, so here it means black, white and gray with one blue accent, and the host page's font.
3. **Out of the way.** Styles never leak onto the host page, and host CSS can still override ours. Quiet buttons sit on the host's background instead of painting their own.
4. **Customizable all the way.** The integrator's theme beats our defaults and the styling a message arrives with. When a theme isn't enough, the integrator can replace the part.
5. **Never take content away.** Users can always tell what happened and what to do next, and a problem never removes what they were looking at.

A change that adds opinionated styling, or takes away a way to override, works against these.

Sections 1 to 5 are the rules. Where `main` doesn't follow one yet, section 6 says so. For the steps to change a themable style, test it and ship it, use the [update-component-theme](.agents/skills/update-component-theme/SKILL.md) skill.

## 1. Tokens

### Palette

Every color comes from `CourierColors` in `courier-ui-core/src/utils/courier-colors.ts`. Don't add a hex value anywhere else. If the palette lacks a shade you need, add it there with a comment that says why it exists.

| Token | Value | Used for |
| --- | --- | --- |
| `black[400]` | `#0A0A0A` | |
| `black[500]` | `#171717` | Light-mode ink, dark-mode surface |
| `black[500_10]`, `black[500_20]` | 10% and 20% of `black[500]` | Light-mode overlays and shadows |
| `gray[200]` | `#F5F5F5` | Light-mode hover, dark-mode `tertiary` hover |
| `gray[400]` | `#3A3A3A` | Dark-mode borders |
| `gray[500]` | `#E5E5E5` | Light-mode borders, light-mode pressed, dark-mode `tertiary` pressed |
| `gray[600]` | `#737373` | Secondary text, light-mode outline |
| `gray[650]` | `#585858` | Dark-mode outline on an outlined button |
| `gray[700]` | `#454545` | Dark-mode pressed where an overlay would show the page through, light-mode `tertiary` pressed |
| `gray[800]` | `#2E2E2E` | Dark-mode hover where an overlay would show the page through, light-mode `tertiary` hover |
| `white[500]` | `#FFFFFF` | Light-mode surface, dark-mode ink |
| `white[500_10]`, `white[500_20]` | 10% and 20% of white | Dark-mode hover and pressed on opaque surfaces |
| `blue[300]`, `blue[600]` | `#93C5FD`, `#1D4ED8` | Link hover, dark and light mode |
| `blue[400]` | `#60A5FA` | Dark-mode link, toast auto-dismiss bar |
| `blue[500]` | `#2563EB` | Light-mode link, default primary color |

Higher numbers are darker, with two exceptions: `black[400]` is darker than `black[500]`, and `gray[400]` is darker than `gray[700]`. Read the value, not the number.

The default accent is `blue[500]`. Core's checkbox and radio take it from `COURIER_DEFAULT_PRIMARY_COLOR`. Preferences takes it from `primaryColor` in its own default themes, with `DEFAULT_PREFERENCES_PRIMARY_COLOR` only as a last fallback. Changing the core constant doesn't move the preferences accent.

### Semantic colors

`theme` in `courier-ui-core/src/utils/theme.ts` names the five colors a mode is built from:

| Role | Light | Dark |
| --- | --- | --- |
| `primary` (ink) | `black[500]` | `white[500]` |
| `secondary` (surface) | `white[500]` | `black[500]` |
| `border` | `gray[500]` | `gray[400]` |
| `link` | `blue[500]` | `blue[400]` |
| `icon` | `black[500]` | `white[500]` |

The two modes are mirror images: ink and surface swap. Prefer a role over a raw palette entry when one fits.

### Type, radius and spacing

- Font family is unset in every default theme, so components inherit the host page's font. Keep it that way.
- Buttons are 14px, weight 500, padding `6px 10px`, radius `4px`. Toast items and the preferences info-state buttons use radius `8px`.
- Info-state titles are 16px, weight 500.

### Color helpers

For a color you don't control (a template's or an integrator's), derive from it instead of hard-coding a pair:

- `shadeTowardMiddle` gives hover and pressed shades of a fill.
- `readableTextColor` picks black or white text for a fill.
- `isDarkColor` tells which end of the scale a color is at.

They understand hex only. Their doc comments give the exact contracts.

## 2. Theming model

- Each UI package has a theme type, a `defaultLightTheme`, a `defaultDarkTheme`, and a `mergeTheme(mode, theme)` that layers the integrator's theme over the default for that mode.
- Each package's theme manager extends `CourierThemeManager` from core. It holds the light theme, the dark theme and the mode, and notifies subscribers when the merged theme changes. Components re-read their theme through that subscription. Don't cache a theme value outside it.
- The mode is `light`, `dark` or `system`, and the default is `system`. In `system`, the theme follows `prefers-color-scheme` live, so an OS switch restyles the page without a reload.
- Integrators set themes with the `light-theme` and `dark-theme` attributes (JSON) and the `mode` attribute, or with `setLightTheme`, `setDarkTheme` and `setMode`. The React, Vue and Angular wrappers pass `lightTheme`, `darkTheme` and `mode` through to those.
- A theme value beats styling that arrives with a message, such as a template's action colors. One deliberate exception: in preferences, a brand's primary color beats the theme's `primaryColor`, so a branded page colors its controls even when the host passes a themed fallback.

## 3. How components are styled

- Building blocks (button, icon, icon button, link) render in a shadow root. The button, icon button and link expose a `part` (`button` or `link`) for hosts that need to reach inside.
- Containers (inbox, toast, preferences, info state, checkbox, radio) mostly render in the light DOM with `<style>` tags. Every selector starts with the element's tag name, so nothing leaks into the host page. Never write a bare class selector.
- Two instances on one page may run different themes or modes, so styles that vary per instance are scoped to the instance. The instance attribute goes inside `:where()`, so the rule keeps the specificity of a plain tag selector and host CSS can still override it. The info state and preferences do this.
- Preferences removes a scoped style tag when the last element using it unmounts. Removal waits a microtask so a re-render doesn't recreate the tag behind host CSS.
- Every element extends `CourierBaseElement`, never `HTMLElement` directly, so the packages import safely during server-side rendering.
- The browser constructs custom elements with no arguments on `cloneNode()` and HTML parsing. A constructor that gets no props calls `markAsStub()` and stays inert, so it can't throw.

## 4. Components

### Core (`courier-ui-core`)

| Element | What it is |
| --- | --- |
| `courier-button` | The one button. Variants `primary`, `secondary`, `tertiary`, `link` |
| `courier-icon`, `courier-icon-button` | SVG icon (from `CourierIconSVGs`) and its clickable form |
| `courier-link` | Inline link |
| `courier-checkbox`, `courier-radio` | Form controls in the accent color |
| `courier-info-state` | Centered title and button, for empty and error states |
| `CourierFactoryElement` | Base for anything an integrator can replace with a factory |
| `CourierSystemThemeElement` | Base for anything that restyles itself when the OS theme changes |

### Button variants

Variants are ordered by how much attention they ask for:

| Variant | Look | Use |
| --- | --- | --- |
| `primary` | Surface fill, hairline border, small shadow | The default. What an action with no style renders as |
| `secondary` | Surface fill, visible outline, no shadow | Outlined |
| `tertiary` | Solid fill in the mode's ink, no border | The one action that is the thing to do |
| `link` | No fill, border or padding, underlined, link color | Text, not a button |

### Packages

- **Inbox**: `courier-inbox` and `courier-inbox-popup-menu`, with header, feed tabs, list, list item, pagination item, skeleton list, unread badge and option menus. Its theme also covers the popup menu.
- **Toast**: `courier-toast`, a stack of `courier-toast-item`s. Its theme has a single `item` block.
- **Preferences**: `courier-preferences`, with sections, topics, channel chips, toggles, channel routing and digest schedule. Its `primaryColor` (or the brand's) drives the accent across all of them.

### Replacing parts

Inbox and toast let the integrator replace their main visible parts. The web components have factory setters (inbox: `setHeader`, `setListItem`, `setPaginationItem`, `setLoadingState`, `setEmptyState`, `setErrorState`, `setErrorFooter`; toast: `setToastItem`, `setToastItemContent`), and the React and Vue wrappers expose them as `render*` props. Preferences has no factories. The theme styles the default parts. A replacement is the integrator's to style.

## 5. UX decisions

### Feedback under the pointer

- Every clickable surface has a visible hover and pressed state in both modes.
- Where page content could show through a translucent overlay (a toast, or a button, since buttons can sit on toasts), hover and pressed fills are opaque: `gray[800]` and `gray[700]` in dark mode. On an opaque surface, such as a popup menu, white at 10% and 20% is fine.
- When the integrator or a template sets its own fill, hover and pressed are derived from that fill with `shadeTowardMiddle` (12% and 22%). Never fall back to `filter: brightness()` on a near-black fill, because it does nothing visible.
- A `transparent` fill counts as no fill. The variant keeps its own hover so the button doesn't look inert.
- A button-styled link answers hover by changing its own color (`blue[600]` light, `blue[300]` dark), never by growing a box.
- A disabled button is at 50% opacity with a not-allowed cursor.

### Contrast

- A border never equals the surface it sits on. Light borders are `gray[500]` and dark borders are `gray[400]`.
- When neither the theme nor the action names a text color, text on a template's hex fill is picked with `readableTextColor`, so a dark fill gets light text.

### Message actions

- Precedence, highest first: the integrator's theme, then the action's own styling from the template, then the variant default. The default themes say nothing about actions, so a template's styling always shows unless the integrator overrides it.
- `style` is matched case-insensitively and trimmed. An unknown style renders as the plain button.
- A color that still contains `{` or `}` (an unresolved template variable) counts as no color, and the variant default applies.
- A legacy `style: "link"` with a white background is an outlined button saved by an older template designer. It renders outlined, not as an underlined link.
- With no fill from the template or the theme, the plain and outlined looks rest on transparent, so they sit on the integrator's background. `tertiary` always paints a fill: the mode's ink unless something overrides it.
- A button without an outline still reserves a 1px transparent border, so filled and outlined buttons line up in the same row.
- Typography set at the top of the actions theme applies to every style. Fills and borders don't carry over to links.

### Loading, empty and error

- Content comes first. If there are messages or preferences to show, show them, whatever else is going on. The loading, empty and error states only appear when there is nothing else to show, one at a time.
- Loading is a skeleton shaped like the content, never a spinner or a blank area. A reload with content on screen keeps the content and shows no skeleton.
- Empty and error states are a title and one button. The inbox empty state says "No Messages" with Refresh, and preferences says "No preferences available" with Refresh. An error state has Retry. The theme can change the title and button text.
- An error state says what went wrong in plain words, such as "Couldn't load your messages". The raw error goes to `onError` and the logs, because it helps developers and not users.
- The inbox lifts its empty and error states a little above the middle of the list. The list starts below the header, so its exact middle looks low in the inbox as a whole. An inbox that sizes to its content doesn't lift them.
- In the inbox, the integrator can replace each state with a factory.

### When a request fails

| What failed | What the user sees |
| --- | --- |
| The first load, with nothing on screen | The error state, with Retry |
| Something the user did: read, archive, save a preference, reload | The change is undone, the content stays, and the error footer says so |
| Loading more messages | Retry at the end of the list, where the next messages would be |
| Something the app did on its own, such as tracking or a background reload | Nothing. It goes to `onError` and the logs |

### Error footer

The error footer is a bar fixed to the bottom of the inbox or preferences. It is for failures that have no place of their own on screen.

- It has an icon, one short sentence in plain words, Retry when trying again could work, and a dismiss button.
- It lines up with the list above it. The visible edge of its icon sits on the list's left text edge, and the visible edge of the X sits on the list's right edge: 20px in the inbox (message titles and timestamps), 24px in preferences. Measure to the drawn shape, not to the button around it. In the inbox the sentence starts at 48px, the same as the title in the header, and the bar is as tall as the header (57px with its border).
- It takes its space from the bottom of the scrolling area. Nothing above it moves, and it never covers a message.
- One shows at a time, and the newest failure replaces the last. It stays until Retry works, the user dismisses it, a later action succeeds or the user signs out. It has no timer, so there is always time to read it.
- It is announced politely to screen readers (`role="status"`) and doesn't take focus.
- It has its own `errorFooter` block in the inbox and preferences themes, in light and dark: background, border, shadow, radius, padding, font, icon, Retry button, dismiss button and animation. The integrator can also replace the whole bar in the inbox with `setErrorFooter` (`renderErrorFooter` in React and Vue).
- With no theme, it uses the `secondary` role for its surface, a 1px `border` line on top, `primary` for the text, `icon` for both icons, 14px text and the `primary` button. It adds no error color, because the words carry the meaning and an integrator's palette may not have one.
- The mobile SDKs follow the same rules and give the bar their platform's own look.

### Signing in and out

- While sign-in is under way, show the skeleton, and keep the same skeleton until the first load finishes. The user sees one change, from loading to content, with no empty or error state flashing in between.
- Loading always ends. After a sign-out, or when no sign-in arrives, show the empty state without Refresh, because there is nobody to refresh for.
- Signing out clears the last user's messages, preferences and error footer right away. So does switching to another user or tenant, which then shows the skeleton.
- Signing the same user in again with a new token changes nothing on screen.

### Keyboard and touch

- The basics work with a keyboard: open, read and archive a message, switch feeds, retry and dismiss an error. Escape closes an open menu.
- Nothing is reachable only by hover, because touch screens and keyboards don't have it.

### Toasts

- Toasts stack. Only the top toast is legible, and only the top toast counts down. The ones behind it freeze and pick up their remaining time when they surface, so the user gets to read each one.
- While the pointer is over the stack, nothing counts down. That includes a toast that arrives under the pointer.
- Auto-dismiss is off by default. When on, the default is 5 seconds and a bar in `autoDismissBarColor` shows the time left.
- The dismiss button is `auto` by default: always visible without auto-dismiss. With it, the button shows on hover and keyboard focus, and always on a touch screen. `visible`, `hover` and `hidden` force one behavior.
- A toast's icon can be hidden (`icon.visible: false`), which also removes the space it holds.

### Modes

- In `system` mode, an OS switch restyles everything on screen, including buttons and empty and error states. A button pinned to `light` or `dark` ignores the switch.

## 6. Known drift

The code on `main` doesn't follow every rule above yet. Don't copy these patterns, and fix them when you're nearby.

**Colors**

- The preferences theme defaults and several preferences components use hex values outside `CourierColors`. The dark theme uses a separate gray scale (`#4B5563`, `#9CA3AF`, `#F9FAFB`).
- Core's checkbox and radio use `#D4D4D4`, `#FFFFFF` and `#171717` literals. The inbox skeleton bar falls back to `#000`, and the inbox subtitle link to `#2563EB`.
- The inbox subtitle link rests at `blue[500]` in both modes and hovers to `blue[400]`, instead of using the mode's link role and link hover colors.
- `courier-link` hovers by dropping opacity rather than changing color, and defaults to light mode instead of following `system`.

**Styling**

- Inbox and toast inject one stylesheet per document, keyed by tag, rather than scoping per instance. Two inboxes or toasts with different themes on one page share one set of rules.

**States and modes**

- The preferences error state is a hand-built button rather than `courier-info-state`, and it has a hover but no pressed state.
- The preferences empty-state button hard-codes `mode: 'system'`, so its variant defaults follow the OS instead of the component's mode.
- The preferences theme's `title` font isn't applied. The header title is styled inline at 20px, weight 600.
- The error footer isn't built yet, nor are its theme block and factory. Until it is, a failed read, archive, preference save or reload with content on screen is undone or skipped without a word.
- When loading more messages fails, the inbox only logs it and the loading placeholder stays, with no Retry.
- Error states show the error's own message. The React and Vue preferences components accept `onError`, but nothing calls it.
- With nobody signed in, the inbox shows the skeleton forever and preferences is blank.
- Signing out leaves the last user's messages and preferences on screen. If the next user's preferences fail to load, the last user's stay, and changing one saves it to the next user's account.
- `signIn` with a new token signs the current user out first, so clearing on sign-out has to tell a token renewal from a real sign-out.
- A keyboard can't reach the inbox's messages. With auto-dismiss on, a toast's dismiss button only shows on hover.
- Preferences has no factories, so an integrator can't replace its states or parts.
- `setLoading(true)` on preferences replaces sections already on screen with the skeleton.
- Toast: changing auto-dismiss or its timeout after mount doesn't restyle. The dismiss button keeps its old visibility rule, and the bar keeps its old duration.

**Actions**

- An own fill that isn't hex (`black`, `rgb(...)`) can't be shaded, so the button falls back to `filter: brightness()` for hover and pressed.
- A link action with its own text color (from the template or the theme) has no hover or pressed change. The variant's hover color is dropped and the hover fill is transparent.
- Readable text is computed from the template's fill even when the theme replaces that fill, so a theme fill can end up with text picked for a different color.
- The action theme type comments call `button` "the filled button" and `tertiary` "the borderless button". `button` renders as the plain `primary` look and `tertiary` as the solid fill. The inbox and toast actions comments also mention an `outlined` key, which doesn't exist. A comment in core's action styles still says `secondary` is the plain button, `outlined` is the outlined one and `primary` is the solid fill, which is the vocabulary from before the variants were renamed.

## Adding rules

Write each rule as a requirement, with a short reason. When a rule changes a default, say which tokens it uses. When `main` doesn't follow a rule yet, add it to Known drift rather than softening the rule.
