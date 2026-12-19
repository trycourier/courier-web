---
"@trycourier/courier-ui-preferences": patch
---

Fix host CSS that overrides `<courier-preferences>` section and topic styles losing after a load. When the sections came back after the loading skeleton, their `<style>` tags were added at the end of `<head>`, after any host stylesheet added since the element mounted, so equal-specificity overrides stopped applying. The element now adds those tags when it mounts and keeps them in place until it's removed.
