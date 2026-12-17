<script setup lang="ts">
import { h, type VNodeChild } from 'vue';
import { CourierInboxPopupMenu, type CourierInboxStateErrorFactoryProps } from '@trycourier/courier-vue';

const stateStyle = {
  padding: '40px 24px',
  textAlign: 'center',
  opacity: 0.8,
  fontSize: '14px',
} as const;

const renderLoadingState = (): VNodeChild => h('div', { style: stateStyle }, 'Loading your messages…');

const renderEmptyState = (): VNodeChild =>
  h('div', { style: stateStyle }, [
    h('strong', { style: { display: 'block' } }, "You’re all caught up"),
    'New messages will show up here.',
  ]);

const renderErrorState = (props: CourierInboxStateErrorFactoryProps | null | undefined): VNodeChild =>
  h('div', { style: stateStyle }, [
    h('strong', { style: { display: 'block', color: '#dc2626' } }, "Couldn’t load messages"),
    props?.error.message,
  ]);

// Shown at the bottom of the list while the next page loads.
const renderPaginationItem = (): VNodeChild => h('div', { style: { ...stateStyle, padding: '16px' } }, 'Loading more…');
</script>

<template>
  <CourierInboxPopupMenu
    :render-loading-state="renderLoadingState"
    :render-empty-state="renderEmptyState"
    :render-error-state="renderErrorState"
    :render-pagination-item="renderPaginationItem"
  />
</template>
