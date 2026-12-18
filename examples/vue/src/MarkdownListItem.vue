<script setup lang="ts">
import { h, type VNodeChild } from 'vue';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { CourierInbox, type CourierInboxListItemFactoryProps } from '@trycourier/courier-vue';

// Treat message content as untrusted: marked turns Markdown into HTML, and DOMPurify
// strips scripts, event handlers, and javascript: links before it reaches the page.
const toHtml = (markdown: string) => DOMPurify.sanitize(marked.parse(markdown, { async: false }));

const renderListItem = (props: CourierInboxListItemFactoryProps | null | undefined): VNodeChild =>
  props &&
  h('div', { style: { padding: '14px 16px', borderBottom: '1px solid rgb(127 127 127 / 0.15)', fontSize: '14px' } }, [
    h('strong', props.message.title),
    h('div', { innerHTML: toHtml(props.message.preview ?? '') }),
  ]);
</script>

<template>
  <CourierInbox :render-list-item="renderListItem" />
</template>
