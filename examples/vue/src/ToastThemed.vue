<script setup lang="ts">
import { useRouter } from 'vue-router';
import {
  CourierToast,
  useCourier,
  type CourierToastTheme,
  type InboxAction,
  type InboxMessage,
} from '@trycourier/courier-vue';
import ToastIcon from './toast-icon.svg?raw';

const themedToast: CourierToastTheme = {
  item: {
    title: {
      color: '#6366f1',
      weight: '600',
      family: 'Poppins',
      size: '15px',
    },
    body: {
      family: 'Poppins',
      size: '14px',
    },
    actions: {
      font: {
        family: 'Poppins',
        size: '13px',
        weight: '500',
      },
    },
    backgroundColor: '#edeefc',
    border: '1px solid #cdd1ff',
    borderRadius: '15px',
    icon: {
      svg: ToastIcon,
    },
  },
};

const { toast } = useCourier();
const router = useRouter();

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

const showToast = () => {
  toast.value.addMessage({
    messageId: `themed-${nextId++}`,
    title: 'New photos from Fred L.',
    body: 'Fred shared 4 photos with you.',
    actions: [
      { content: 'View inbox', href: '/examples/inbox' },
      { content: 'Dismiss' },
    ],
  });
};

const onToastItemActionClick = ({ message, action }: { message: InboxMessage; action: InboxAction }) => {
  if (action.href) router.push(action.href);
  else toast.value.removeMessage(message);
};
</script>

<template>
  <button type="button" @click="showToast">Show a themed toast</button>
  <CourierToast :light-theme="themedToast" mode="light" :on-toast-item-action-click="onToastItemActionClick" />
</template>
