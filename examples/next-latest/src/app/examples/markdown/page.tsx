'use client';

import Markdown from 'markdown-to-jsx';
import { CourierInbox, type CourierInboxListItemFactoryProps } from '@trycourier/courier-react';

// Treat message content as untrusted: with raw HTML parsing off, any HTML in a
// message shows up as text instead of becoming part of your page.
const options = { disableParsingRawHTML: true };

export default function MarkdownListItem() {
  return (
    <CourierInbox
      renderListItem={(props: CourierInboxListItemFactoryProps | null | undefined) =>
        props && (
          <div style={{ padding: '14px 16px', borderBottom: '1px solid rgb(127 127 127 / 0.15)', fontSize: 14 }}>
            <strong style={{ display: 'block' }}>{props.message.title}</strong>
            <Markdown options={options}>{props.message.preview ?? ''}</Markdown>
          </div>
        )
      }
    />
  );
}
