---
"@trycourier/courier-ui-core": minor
"@trycourier/courier-ui-inbox": minor
"@trycourier/courier-ui-toast": minor
"@trycourier/courier-angular": minor
"@trycourier/courier-react": minor
"@trycourier/courier-react-17": minor
"@trycourier/courier-vue": minor
---

Open an action button's link when it's clicked. Until now a click only reached your code, so a button did nothing unless you handled it. Web links open in a new tab.

Nothing changes if you pass `onMessageActionClick` or `onToastItemActionClick`, or bind the Angular outputs.

**If you handle clicks with a `message-action-click` DOM event listener, call `event.preventDefault()` in it.** Otherwise a button that has a link now also opens it in a new tab, whatever your listener does:

```js
inbox.addEventListener("message-action-click", (event) => {
  event.preventDefault();
  handleAction(event.detail.message, event.detail.action);
});
```
