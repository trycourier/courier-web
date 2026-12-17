<script setup lang="ts">
import { CourierToast, useCourier } from '@trycourier/courier-vue';

const { toast } = useCourier();

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

// New inbox messages show up as toasts on their own. This adds one by hand.
const showToast = () => {
  toast.value.addMessage({
    messageId: `basic-${nextId++}`,
    title: 'New photos from Fred L.',
    body: 'Fred shared 4 photos with you.',
  });
};
</script>

<template>
  <button type="button" @click="showToast">Show a toast</button>
  <CourierToast />
</template>
