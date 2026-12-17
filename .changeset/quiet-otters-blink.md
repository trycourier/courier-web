---
"@trycourier/courier-ui-preferences": patch
---

Fix preference centers that run different themes on one page sharing colors: each `<courier-preferences>` now styles only its own subtree. The empty and error states, and the header description, now follow a theme change at runtime (`setMode`, or the system switching light/dark) instead of keeping the old mode's look.
