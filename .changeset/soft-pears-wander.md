---
"@trycourier/courier-ui-core": patch
---

Fix empty and error states on one page sharing their title color: each `CourierInfoState` now scopes its title styles to itself, so a light inbox and a dark one keep their own look.
