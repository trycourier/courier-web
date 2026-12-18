<script setup lang="ts">
import { h, type VNodeChild } from 'vue';
import { useRouter } from 'vue-router';
import { CourierToast, useCourier, type CourierToastItemFactoryProps } from '@trycourier/courier-vue';

const { toast } = useCourier();
const router = useRouter();

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

const showToast = () => {
  toast.value.addMessage({
    messageId: `custom-${nextId++}`,
    title: 'New photos from Fred L.',
    body: 'Fred shared 4 photos with you.',
  });
};

const buttonStyle = (background: string, color: string) => ({
  padding: '6px 12px',
  border: 0,
  borderRadius: '6px',
  background,
  color,
  font: 'inherit',
  fontSize: '13px',
  cursor: 'pointer',
});

// Replaces the whole toast, including its buttons.
const renderToastItem = ({ message }: CourierToastItemFactoryProps): VNodeChild =>
  h(
    'div',
    {
      style: {
        marginBottom: '8px',
        padding: '16px',
        border: '1px solid rgb(127 127 127 / 0.25)',
        borderRadius: '12px',
        // System colors follow the page's light or dark scheme.
        background: 'Canvas',
        color: 'CanvasText',
        boxShadow: '0 4px 12px rgb(0 0 0 / 0.08)',
        fontFamily: 'system-ui, sans-serif',
      },
    },
    [
      h('strong', { style: { display: 'block', fontSize: '14px' } }, message.title),
      h('p', { style: { margin: '4px 0 12px', opacity: 0.7, fontSize: '13px' } }, message.body),
      h('div', { style: { display: 'flex', gap: '8px' } }, [
        h('button', { type: 'button', style: buttonStyle('#4f46e5', '#fff'), onClick: () => router.push('/examples/inbox') }, 'View inbox'),
        h(
          'button',
          { type: 'button', style: buttonStyle('rgb(127 127 127 / 0.15)', 'inherit'), onClick: () => toast.value.removeMessage(message) },
          'Dismiss',
        ),
      ]),
    ],
  );
</script>

<template>
  <button type="button" @click="showToast">Show a custom toast</button>
  <CourierToast :render-toast-item="renderToastItem" />
</template>
