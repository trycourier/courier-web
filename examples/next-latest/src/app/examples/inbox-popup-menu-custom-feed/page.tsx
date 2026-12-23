'use client';

import {
  CourierInboxPopupMenu,
  type CourierInboxFeed,
} from '@trycourier/courier-react'

const feeds: CourierInboxFeed[] = [
  {
    feedId: 'all',
    title: 'All',
    tabs: [
      {
        datasetId: 'all',
        title: 'All',
        filter: {}
      }
    ]
  },
  {
    feedId: 'jobs',
    title: 'Jobs',
    tabs: [
      {
        datasetId: 'jobs',
        title: 'Jobs',
        filter: { tags: ['job'] }
      }
    ]
  },
  {
    feedId: 'my-posts',
    title: 'My Posts',
    tabs: [
      {
        datasetId: 'all-my-posts',
        title: 'All',
        filter: { tags: ['my_post'] }
      },
      {
        datasetId: 'comments',
        title: 'Comments',
        filter: { tags: ['comment'] }
      },
      {
        datasetId: 'reactions',
        title: 'Reactions',
        filter: { tags: ['reaction'] }
      },
      {
        datasetId: 'reposts',
        title: 'Reposts',
        filter: { tags: ['repost'] }
      }
    ]
  },
  {
    feedId: 'mentions',
    title: 'Mentions',
    tabs: [
      {
        datasetId: 'mentions',
        title: 'Mentions',
        filter: { tags: ['mention'] }
      }
    ]
  }
];

export default function PopupCustomFeed() {
  return (
    <div style={{ padding: '24px' }}>
      <CourierInboxPopupMenu feeds={feeds} />
    </div>
  );
}

