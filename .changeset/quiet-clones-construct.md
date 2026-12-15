---
"@trycourier/courier-ui-core": patch
"@trycourier/courier-ui-inbox": patch
"@trycourier/courier-ui-toast": patch
---

Stop the inbox, toast and button custom elements from throwing `TypeError: Cannot read properties of undefined` when the browser constructs them without arguments, for example when a page or extension calls `cloneNode()` on a tree that contains them. Such an instance now stays inert: inserting it into the page or removing it is a no-op, and it no longer listens for system theme changes.
