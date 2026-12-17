<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { CourierInbox, type CourierInboxElement } from '@trycourier/courier-vue';

const inbox = ref<{ getElement: () => CourierInboxElement | null }>();

// getElement() returns the <courier-inbox> element itself, so you can call its
// methods. Here it hides the built-in header as soon as the inbox mounts.
onMounted(() => {
  inbox.value?.getElement()?.removeHeader();
});
</script>

<template>
  <CourierInbox ref="inbox" />
</template>
