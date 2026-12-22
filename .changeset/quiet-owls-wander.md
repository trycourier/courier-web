---
"@trycourier/courier-ui-inbox": patch
---

Restyle the inbox error state on a theme or system light/dark change. When a reload fails (after sign-in, on mount, on retry, after `setFeeds`, or from `refresh()`), show the error state if the tab on screen failed and has no messages to keep, and log it instead of rejecting unhandled when nothing awaits it. A failure in another tab, or one a newer load has replaced, leaves the tab on screen alone. Signing in as a different user now drops the previous user's messages and unread counts from every registered feed, so a failed or late response can't bring them back.
