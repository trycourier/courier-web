---
"@trycourier/courier-js": minor
"@trycourier/courier-ui-inbox": patch
---

Keep the inbox and toasts live after a dropped connection. Realtime listeners were removed whenever the socket closed, including when it was about to reconnect, so new messages stopped appearing until the page reloaded. Listeners now last until sign-out, and the inbox fetches what it missed once it reconnects.
