<script setup lang="ts">
import { h, type VNodeChild } from 'vue';
import {
  CourierInbox,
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
        display: 'flex',
        gap: '12px',
        width: '100%',
        padding: '14px 16px',
        border: 0,
        borderBottom: '1px solid rgb(127 127 127 / 0.15)',
        background: unread ? 'rgb(99 102 241 / 0.08)' : 'transparent',
        color: 'inherit',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      },
    },
    [
      h('span', {
        'aria-label': unread ? 'Unread' : undefined,
        style: {
          flex: 'none',
          width: '8px',
          height: '8px',
          marginTop: '6px',
          borderRadius: '50%',
          background: unread ? '#4f46e5' : 'transparent',
        },
      }),
      h('span', { style: { flex: 1, minWidth: 0 } }, [
        h('strong', { style: { display: 'block', fontSize: '14px', fontWeight: unread ? 600 : 500 } }, message.title),
        h('span', { style: { display: 'block', marginTop: '2px', opacity: 0.7, fontSize: '13px' } }, message.preview ?? message.body),
      ]),
      message.created &&
        h(
          'time',
          { dateTime: message.created, style: { flex: 'none', color: '#a1a1aa', fontSize: '12px' } },
          new Date(message.created).toLocaleDateString(),
        ),
    ],
  );
}

// Your row replaces the built-in one, so wire up its behavior yourself:
// here a click marks the message read.
const renderListItem = (props: CourierInboxListItemFactoryProps | null | undefined): VNodeChild =>
  props && messageRow(props.message, () => inbox.value.readMessage(props.message));
</script>

<template>
  <CourierInbox :render-list-item="renderListItem" />
</template>
