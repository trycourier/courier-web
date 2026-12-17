'use client';

import { useEffect, useRef } from 'react';
import { CourierToast, useCourier } from '@trycourier/courier-react';

const AUTO_DISMISS_TIMEOUT_MS = 6000;
const STACK_STAGGER_MS = 400;

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

export default function ToastAutoDismiss() {
  const courier = useCourier();
  const timers = useRef<number[]>([]);

  // Don't add toasts to another page after you leave this one.
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const showToast = () => {
    courier.toast.addMessage({
      messageId: `auto-dismiss-${nextId++}`,
      title: 'New photos from Fred L.',
      body: 'Fred shared 4 photos with you.',
    });
  };

  // Spaced out so you can watch the stack build.
  const showThree = () => {
    showToast();
    timers.current.push(
      window.setTimeout(showToast, STACK_STAGGER_MS),
      window.setTimeout(showToast, STACK_STAGGER_MS * 2),
    );
  };

  return (
    <>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={showToast}>Show a toast</button>
        <button type="button" onClick={showThree}>Show three</button>
      </div>
      <p style={{ opacity: 0.7, fontSize: 14 }}>
        Only the top toast counts down, so a stack closes one at a time. Hover to pause.
      </p>
      <CourierToast autoDismiss autoDismissTimeoutMs={AUTO_DISMISS_TIMEOUT_MS} />
    </>
  );
}
