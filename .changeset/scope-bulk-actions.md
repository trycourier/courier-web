---
"@trycourier/courier-js": patch
"@trycourier/courier-ui-inbox": patch
---

"Read All", "Archive All" and "Archive Read" now only change the messages in the open tab. They used to change every message the user had, so Archive All chosen in the Archive tab archived the whole inbox. With a `tenantId`, they no longer change other tenants' messages. In a tab that only lists unread messages, Archive Read archives the read messages that match the tab's other filters.

`readAllMessages`, `archiveAllMessages` and `archiveReadMessages` on the datastore take an optional `datasetId`, and `readAll`, `archiveAll` and `archiveRead` on the client take an optional `filter`. Called without either, they cover every message as before, or every message in the client's tenant.
