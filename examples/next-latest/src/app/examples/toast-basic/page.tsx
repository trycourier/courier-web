'use client';

import { CourierToast, useCourier } from '@trycourier/courier-react';

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

export default function ToastBasic() {
  const courier = useCourier();

  // New inbox messages show up as toasts on their own. This adds one by hand.
  const showToast = () => {
    courier.toast.addMessage({
      messageId: `basic-${nextId++}`,
      title: 'New photos from Fred L.',
      body: 'Fred shared 4 photos with you.',
    });
  };

  return (
    <>
      <button type="button" onClick={showToast}>Show a toast</button>
      <CourierToast />
    </>
  );
}
