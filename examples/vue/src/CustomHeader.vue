<script setup lang="ts">
import { h, ref, type VNodeChild } from 'vue';
import {
  CourierInbox,
  type CourierInboxElement,
  type CourierInboxFeed,
  type CourierInboxHeaderFactoryProps,
} from '@trycourier/courier-vue';

const feeds: CourierInboxFeed[] = [
  { feedId: 'inbox', title: 'Inbox', tabs: [{ datasetId: 'inbox', title: 'Inbox', filter: {} }] },
  { feedId: 'archive', title: 'Archive', tabs: [{ datasetId: 'archive', title: 'Archive', filter: { archived: true } }] },
];

const inbox = ref<{ getElement: () => CourierInboxElement | null }>();

// Your header gets every feed, with its tabs, unread counts, and which one is
// selected. Switch feeds through the inbox element.
const renderHeader = (props: CourierInboxHeaderFactoryProps | null | undefined): VNodeChild =>
  h(
    'div',
    { style: { display: 'flex', gap: '4px', padding: '12px', borderBottom: '1px solid rgb(127 127 127 / 0.25)' } },
    props?.feeds.map(feed => {
      const unread = feed.tabs.reduce((sum, tab) => sum + tab.unreadCount, 0);
      return h(
        'button',
        {
          key: feed.feedId,
          type: 'button',
          'aria-pressed': feed.isSelected,
          onClick: () => inbox.value?.getElement()?.selectFeed(feed.feedId),
          style: {
            padding: '6px 12px',
            border: 0,
            borderRadius: '6px',
            background: feed.isSelected ? 'rgb(99 102 241 / 0.15)' : 'transparent',
            color: 'inherit',
            font: 'inherit',
            fontSize: '14px',
            fontWeight: feed.isSelected ? 600 : 400,
            cursor: 'pointer',
          },
        },
        unread > 0 ? `${feed.title} (${unread})` : feed.title,
      );
    }),
  );
</script>

<template>
  <CourierInbox ref="inbox" :feeds="feeds" :render-header="renderHeader" />
</template>
