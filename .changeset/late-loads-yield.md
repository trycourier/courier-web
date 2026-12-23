---
"@trycourier/courier-ui-inbox": patch
---

Fix a slow failed tab load on `<courier-inbox>` replacing newer messages with the error state. If you switched away from a tab and back while its first load was still running, and that load failed after the newer one finished, the list showed the error. Now only the latest load for a tab can show its error state.
