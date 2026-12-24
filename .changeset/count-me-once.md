---
"@trycourier/courier-ui-inbox": patch
---

Stop the popup menu's badge and `totalUnreadCount` from over-counting. The total used to add up every tab, so archived messages were included and a message shown in two tabs counted twice. Your badge may show a lower number after upgrading.

If two of your tabs filter on different tags and no tab includes both, a message with both tags is counted in each until it loads.
