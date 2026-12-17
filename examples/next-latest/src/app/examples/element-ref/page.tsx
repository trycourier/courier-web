'use client';

import { CourierInbox, type CourierInboxElement } from '@trycourier/courier-react';

// The ref is the <courier-inbox> element itself, so you can call its methods.
// Here it hides the built-in header as soon as the inbox mounts.
function hideHeader(inbox: CourierInboxElement | null) {
  inbox?.removeHeader();
}

export default function ElementRef() {
  return <CourierInbox ref={hideHeader} />;
}
