---
"@trycourier/courier-ui-inbox": patch
---

Restyle the inbox error state on a theme or system light/dark change. When a reload fails (after sign-in, on mount, on retry, or after `setFeeds`), log it and show the error state if the tab on screen failed, instead of rejecting unhandled. A failure in another tab, or one a newer load has replaced, leaves the tab on screen alone.
