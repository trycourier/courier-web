'use client';

import { useRouter } from 'next/navigation';
import {
  CourierToast,
  useCourier,
  type CourierToastItemFactoryProps,
} from '@trycourier/courier-react';

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

type ToastCardProps = CourierToastItemFactoryProps & {
  onView: () => void;
  onDismiss: () => void;
};

// Replaces the whole toast, including its buttons.
function ToastCard({ message, onView, onDismiss }: ToastCardProps) {
  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        marginBottom: 8,
        padding: 16,
        border: '1px solid rgb(127 127 127 / 0.25)',
        borderRadius: 12,
        // System colors follow the page's light or dark scheme.
        background: 'Canvas',
        color: 'CanvasText',
        boxShadow: '0 4px 12px rgb(0 0 0 / 0.08)',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <strong style={{ display: 'block', fontSize: 14 }}>{message.title}</strong>
        <p style={{ margin: '4px 0 12px', opacity: 0.7, fontSize: 13 }}>{message.body}</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={onView} style={buttonStyle('#4f46e5', '#fff')}>
            View inbox
          </button>
          <button type="button" onClick={onDismiss} style={buttonStyle('rgb(127 127 127 / 0.15)', 'inherit')}>
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}

const buttonStyle = (background: string, color: string) => ({
  padding: '6px 12px',
  border: 0,
  borderRadius: 6,
  background,
  color,
  font: 'inherit',
  fontSize: 13,
  cursor: 'pointer',
});

export default function ToastCustom() {
  const courier = useCourier();
  const router = useRouter();

  const showToast = () => {
    courier.toast.addMessage({
      messageId: `custom-${nextId++}`,
      title: 'New photos from Fred L.',
      body: 'Fred shared 4 photos with you.',
    });
  };

  return (
    <>
      <button type="button" onClick={showToast}>Show a custom toast</button>
      <CourierToast
        renderToastItem={props => (
          <ToastCard
            {...props}
            onView={() => router.push('/examples/inbox')}
            onDismiss={() => courier.toast.removeMessage(props.message)}
          />
        )}
      />
    </>
  );
}
