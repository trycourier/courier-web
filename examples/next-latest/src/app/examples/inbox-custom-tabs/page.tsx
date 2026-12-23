'use client';

import {
  CourierInbox,
  type CourierInboxFeed,
} from '@trycourier/courier-react'

// One feed, five tabs. Each tab is its own filtered view of the same messages.
const feeds: CourierInboxFeed[] = [
  {
    feedId: 'notifications',
    title: 'Notifications',
    tabs: [
      {
        datasetId: 'all-notifications',
        title: 'All',
        filter: {}
      },
      {
        datasetId: 'unread-notifications',
        title: 'Unread',
        filter: { status: 'unread' }
      },
      {
        datasetId: 'read-notifications',
        title: 'Read',
        filter: { status: 'read' }
      },
      {
        datasetId: 'important',
        title: 'Important',
        filter: { tags: ['important'] }
      },
      {
        datasetId: 'archived',
        title: 'Archived',
        filter: { archived: true }
      }
    ]
  }
];

export default function InboxCustomTabs() {
  return (
    <CourierInbox feeds={feeds} />
  );
}

