'use client';

import { CourierInboxPopupMenu } from '@trycourier/courier-react';

export default function Alignment() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0 480px' }}>
      <CourierInboxPopupMenu
        // top-, center-, or bottom- followed by left, center, or right
        popupAlignment="top-right"
        popupWidth="340px"
        popupHeight="400px"
        // Offsets from the button
        top="44px"
        right="44px"
      />
    </div>
  );
}
