'use client';

import { useState } from 'react';
import { CourierInbox } from '@trycourier/courier-react';

export default function InboxActions() {
  const [lastEvent, setLastEvent] = useState('Click, long-press, or use an action on a message.');

  return (
    <>
      <p
        role="status"
        style={{ margin: '0 0 12px', padding: '10px 12px', borderRadius: 8, background: 'rgb(127 127 127 / 0.12)', fontSize: 14 }}
      >
        {lastEvent}
      </p>
      <CourierInbox
        onMessageClick={({ message, index }) => setLastEvent(`Clicked message ${index + 1}: "${message.title}"`)}
        onMessageActionClick={({ message, action }) => setLastEvent(`Clicked "${action.content}" on "${message.title}"`)}
        onMessageLongPress={({ message }) => setLastEvent(`Long-pressed "${message.title}"`)}
      />
    </>
  );
}
