'use client';

import {
  CourierInboxPopupMenu,
  type CourierInboxMenuButtonFactoryProps,
} from '@trycourier/courier-react';

function MenuButton({ unreadCount }: { unreadCount: number }) {
  return (
    <button
      type="button"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 14px',
        border: '1px solid rgb(127 127 127 / 0.35)',
        borderRadius: 999,
        background: 'transparent',
        color: 'inherit',
        font: 'inherit',
        fontSize: 14,
        cursor: 'pointer',
      }}
    >
      Notifications
      {unreadCount > 0 && (
        <span
          style={{
            minWidth: 20,
            padding: '1px 6px',
            borderRadius: 999,
            background: '#4f46e5',
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {unreadCount}
        </span>
      )}
    </button>
  );
}

export default function CustomMenuButton() {
  return (
    <CourierInboxPopupMenu
      renderMenuButton={(props: CourierInboxMenuButtonFactoryProps | null | undefined) => (
        <MenuButton unreadCount={props?.totalUnreadCount ?? 0} />
      )}
    />
  );
}
