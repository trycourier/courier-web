---
"@trycourier/courier-ui-inbox": patch
---

Keep the inbox's messages on screen when a request to read, archive or track a message fails. One failed request, even the tracking sent when a message scrolls into view, used to replace the whole list with the error state. Now the error state only shows when messages fail to load and there are none to keep. A failed read or archive is undone in the list, without also undoing or keeping other changes made while it was in flight, and `onError` listeners still hear about each failed request.
