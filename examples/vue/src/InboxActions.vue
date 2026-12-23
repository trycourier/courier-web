<script setup lang="ts">
import { ref } from 'vue';
import {
  CourierInbox,
  type CourierInboxListItemActionFactoryProps,
  type CourierInboxListItemFactoryProps,
} from '@trycourier/courier-vue';

const lastEvent = ref('Click, long-press, or use an action on a message.');

const onMessageClick = ({ message, index }: CourierInboxListItemFactoryProps) => {
  lastEvent.value = `Clicked message ${index + 1}: "${message.title}"`;
};
const onMessageActionClick = ({ message, action }: CourierInboxListItemActionFactoryProps) => {
  lastEvent.value = `Clicked "${action.content}" on "${message.title}"`;
};
const onMessageLongPress = ({ message }: CourierInboxListItemFactoryProps) => {
  lastEvent.value = `Long-pressed "${message.title}"`;
};
</script>

<template>
  <p
    role="status"
    :style="{ margin: '0 0 12px', padding: '10px 12px', borderRadius: '8px', background: 'rgb(127 127 127 / 0.12)', fontSize: '14px' }"
  >
    {{ lastEvent }}
  </p>
  <CourierInbox
    :on-message-click="onMessageClick"
    :on-message-action-click="onMessageActionClick"
    :on-message-long-press="onMessageLongPress"
  />
</template>
