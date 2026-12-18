---
"@trycourier/courier-ui-inbox": patch
---

Fix `selectFeed()` and `selectTab()` on `<courier-inbox>` rejecting as an unhandled promise when no user is signed in. Before sign-in they now only switch the view (signing in loads every tab), and a tab that fails to load shows the list's error state instead of a loading skeleton that never resolves.
