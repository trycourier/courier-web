'use client';

import { CourierInboxPopupMenu } from '@trycourier/courier-react';

const stateStyle = {
  padding: '40px 24px',
  textAlign: 'center',
  opacity: 0.7,
  fontSize: 14,
} as const;

export default function CustomOther() {
  return (
    <CourierInboxPopupMenu
      renderLoadingState={() => <div style={stateStyle}>Loading your messages…</div>}
      renderEmptyState={() => (
        <div style={stateStyle}>
          <strong style={{ display: 'block', color: 'inherit' }}>You’re all caught up</strong>
          New messages will show up here.
        </div>
      )}
      renderErrorState={props => (
        <div style={stateStyle}>
          <strong style={{ display: 'block', color: '#dc2626' }}>Couldn’t load messages</strong>
          {props?.error.message}
        </div>
      )}
      // Shown at the bottom of the list while the next page loads.
      renderPaginationItem={() => <div style={{ ...stateStyle, padding: 16 }}>Loading more…</div>}
    />
  );
}
