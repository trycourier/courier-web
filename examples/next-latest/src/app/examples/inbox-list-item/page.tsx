'use client';

import {
  CourierInbox,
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
        display: 'flex',
        gap: 12,
        width: '100%',
        padding: '14px 16px',
        border: 0,
        borderBottom: '1px solid rgb(127 127 127 / 0.15)',
        background: unread ? 'rgb(99 102 241 / 0.08)' : 'transparent',
        color: 'inherit',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <span
        aria-label={unread ? 'Unread' : undefined}
        style={{
          flex: 'none',
          width: 8,
          height: 8,
          marginTop: 6,
          borderRadius: '50%',
          background: unread ? '#4f46e5' : 'transparent',
        }}
      />
      <span style={{ flex: 1, minWidth: 0 }}>
        <strong style={{ display: 'block', fontSize: 14, fontWeight: unread ? 600 : 500 }}>
          {message.title}
        </strong>
        <span style={{ display: 'block', marginTop: 2, opacity: 0.7, fontSize: 13 }}>
          {message.preview ?? message.body}
        </span>
      </span>
      {message.created && (
        <time dateTime={message.created} style={{ flex: 'none', color: '#a1a1aa', fontSize: 12 }}>
          {new Date(message.created).toLocaleDateString()}
        </time>
      )}
    </button>
  );
}

export default function CustomListItems() {
  const { inbox } = useCourier();

  // Your row replaces the built-in one, so wire up its behavior yourself:
  // here a click marks the message read.
  return (
    <CourierInbox
      renderListItem={(props: CourierInboxListItemFactoryProps | null | undefined) =>
        props && <MessageRow message={props.message} onClick={() => inbox.readMessage(props.message)} />
      }
    />
  );
}
