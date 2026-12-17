<script setup lang="ts">
import { h, type VNodeChild } from 'vue';
import { CourierInboxPopupMenu, type CourierInboxMenuButtonFactoryProps } from '@trycourier/courier-vue';

const renderMenuButton = (props: CourierInboxMenuButtonFactoryProps | null | undefined): VNodeChild => {
  const unreadCount = props?.totalUnreadCount ?? 0;
  return h(
    'button',
    {
      type: 'button',
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 14px',
        border: '1px solid rgb(127 127 127 / 0.35)',
        borderRadius: '999px',
        background: 'transparent',
        color: 'inherit',
        font: 'inherit',
        fontSize: '14px',
        cursor: 'pointer',
      },
    },
    [
      'Notifications',
      unreadCount > 0 &&
        h(
          'span',
          {
            style: {
              minWidth: '20px',
              padding: '1px 6px',
              borderRadius: '999px',
              background: '#4f46e5',
              color: '#fff',
              fontSize: '12px',
              fontWeight: 600,
            },
          },
          unreadCount,
        ),
    ],
  );
};
</script>

<template>
  <CourierInboxPopupMenu :render-menu-button="renderMenuButton" />
</template>
