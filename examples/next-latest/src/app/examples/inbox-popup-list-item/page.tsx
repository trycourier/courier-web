'use client';

import {
  CourierInboxPopupMenu,
  useCourier,
  type CourierInboxListItemFactoryProps,
  type InboxMessage,
} from '@trycourier/courier-react';

type MessageRowProps = {
  message: InboxMessage;
  onClick: () => void;
};

function MessageRow({ message, onClick }: MessageRowProps) {
  const unread = !message.read;
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'block',
        width: '100%',
        padding: '12px 16px',
        border: 0,
        borderBottom: '1px solid rgb(127 127 127 / 0.15)',
        borderLeft: `3px solid ${unread ? '#4f46e5' : 'transparent'}`,
        background: 'transparent',
        color: 'inherit',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <strong style={{ display: 'block', fontSize: 14, fontWeight: unread ? 600 : 500 }}>
        {message.title}
      </strong>
      <span style={{ display: 'block', marginTop: 2, opacity: 0.7, fontSize: 13 }}>
        {message.preview ?? message.body}
      </span>
    </button>
  );
}

export default function PopupCustomListItem() {
  const { inbox } = useCourier();

  // Your row replaces the built-in one, so wire up its behavior yourself:
  // here a click marks the message read.
  return (
    <CourierInboxPopupMenu
      renderListItem={(props: CourierInboxListItemFactoryProps | null | undefined) =>
        props && <MessageRow message={props.message} onClick={() => inbox.readMessage(props.message)} />
      }
    />
  );
}
