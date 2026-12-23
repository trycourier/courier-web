---
"@trycourier/courier-ui-core": minor
"@trycourier/courier-ui-inbox": minor
"@trycourier/courier-ui-toast": minor
"@trycourier/courier-angular": minor
---

Open an action button's link when it's clicked. Until now a click only reached your code, so a button did nothing unless you handled it. Web links open in a new tab.

Nothing changes if you pass `onMessageActionClick` or `onToastItemActionClick`, or bind the Angular outputs. If you listen for the `message-action-click` DOM event and open the link yourself, call `event.preventDefault()` so it doesn't open twice.
