<script setup lang="ts">
import { onBeforeUnmount } from 'vue';
import { CourierToast, useCourier } from '@trycourier/courier-vue';

const AUTO_DISMISS_TIMEOUT_MS = 6000;
const STACK_STAGGER_MS = 400;

const { toast } = useCourier();
const timers: number[] = [];

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

// Don't add toasts to another page after you leave this one.
onBeforeUnmount(() => timers.forEach(clearTimeout));

const showToast = () => {
  toast.value.addMessage({
    messageId: `auto-dismiss-${nextId++}`,
    title: 'New photos from Fred L.',
    body: 'Fred shared 4 photos with you.',
  });
};

// Spaced out so you can watch the stack build.
const showThree = () => {
  showToast();
  timers.push(window.setTimeout(showToast, STACK_STAGGER_MS), window.setTimeout(showToast, STACK_STAGGER_MS * 2));
};
</script>

<template>
  <div :style="{ display: 'flex', gap: '8px' }">
    <button type="button" @click="showToast">Show a toast</button>
    <button type="button" @click="showThree">Show three</button>
  </div>
  <p :style="{ opacity: 0.7, fontSize: '14px' }">
    Only the top toast counts down, so a stack closes one at a time. Hover to pause.
  </p>
  <CourierToast auto-dismiss :auto-dismiss-timeout-ms="AUTO_DISMISS_TIMEOUT_MS" />
</template>
