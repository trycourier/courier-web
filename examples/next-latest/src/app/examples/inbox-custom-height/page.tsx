'use client';

import { CourierInbox } from '@trycourier/courier-react';

export default function CustomHeight() {
  // Any CSS height. Messages past it scroll inside the inbox.
  return <CourierInbox height="50vh" />;
}
