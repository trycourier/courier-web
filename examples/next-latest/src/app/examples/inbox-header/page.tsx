'use client';

import { useRef } from 'react';
import {
  CourierInbox,
  type CourierInboxElement,
  type CourierInboxFeed,
  type CourierInboxHeaderFactoryProps,
} from '@trycourier/courier-react';

const feeds: CourierInboxFeed[] = [
  { feedId: 'inbox', title: 'Inbox', tabs: [{ datasetId: 'inbox', title: 'Inbox', filter: {} }] },
  { feedId: 'archive', title: 'Archive', tabs: [{ datasetId: 'archive', title: 'Archive', filter: { archived: true } }] },
];

export default function CustomHeader() {
  const inbox = useRef<CourierInboxElement>(null);

  // Your header gets every feed, with its tabs, unread counts, and which one is
  // selected. Switch feeds through the inbox element.
  const renderHeader = (props: CourierInboxHeaderFactoryProps | null | undefined) => (
    <div style={{ display: 'flex', gap: 4, padding: 12, borderBottom: '1px solid rgb(127 127 127 / 0.25)' }}>
      {props?.feeds.map(feed => {
        const unread = feed.tabs.reduce((sum, tab) => sum + tab.unreadCount, 0);
        return (
          <button
            key={feed.feedId}
            type="button"
            aria-pressed={feed.isSelected}
            onClick={() => inbox.current?.selectFeed(feed.feedId)}
            style={{
              padding: '6px 12px',
              border: 0,
              borderRadius: 6,
              background: feed.isSelected ? 'rgb(99 102 241 / 0.15)' : 'transparent',
              color: 'inherit',
              font: 'inherit',
              fontSize: 14,
              fontWeight: feed.isSelected ? 600 : 400,
              cursor: 'pointer',
            }}
          >
            {feed.title}
            {unread > 0 && ` (${unread})`}
          </button>
        );
      })}
    </div>
  );

  return <CourierInbox ref={inbox} feeds={feeds} renderHeader={renderHeader} />;
}
