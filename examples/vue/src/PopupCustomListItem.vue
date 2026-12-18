<script setup lang="ts">
import { h, type VNodeChild } from 'vue';
import {
  CourierInboxPopupMenu,
  useCourier,
  type CourierInboxListItemFactoryProps,
  type InboxMessage,
} from '@trycourier/courier-vue';

const { inbox } = useCourier();

function messageRow(message: InboxMessage, onClick: () => void): VNodeChild {
  const unread = !message.read;
  return h(
    'button',
    {
      type: 'button',
      onClick,
      style: {
        display: 'block',
        width: '100%',
        padding: '12px 16px',
        border: 0,
        borderBottom: '1px solid rgb(127 127 127 / 0.15)',
        borderLeft: `3px solid ${unread ? '#4f46e5' : 'transparent'}`,
        background: 'transparent',
        color: 'inherit',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      },
    },
    [
      h('strong', { style: { display: 'block', fontSize: '14px', fontWeight: unread ? 600 : 500 } }, message.title),
      h('span', { style: { display: 'block', marginTop: '2px', opacity: 0.7, fontSize: '13px' } }, message.preview ?? message.body),
    ],
  );
}

// Your row replaces the built-in one, so wire up its behavior yourself:
// here a click marks the message read.
const renderListItem = (props: CourierInboxListItemFactoryProps | null | undefined): VNodeChild =>
  props && messageRow(props.message, () => inbox.value.readMessage(props.message));
</script>

<template>
  <CourierInboxPopupMenu :render-list-item="renderListItem" />
</template>
