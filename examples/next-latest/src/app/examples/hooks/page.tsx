'use client';

import { useEffect, useState } from 'react';
import {
  defaultFeeds,
  useCourier,
  type CourierUserPreferencesTopic,
} from '@trycourier/courier-react';

// A topic the user hasn't changed reports UNKNOWN. Show its default instead, the
// same way the preferences component does.
const statusLabels: Record<string, string> = { OPTED_IN: 'on', OPTED_OUT: 'off', REQUIRED: 'required' };
const statusLabel = (topic: CourierUserPreferencesTopic) =>
  statusLabels[topic.status === 'UNKNOWN' ? topic.defaultStatus : topic.status] ?? 'not set';

// Your own UI on top of Courier's data: no inbox or preferences component.
export default function Hooks() {
  const { auth, inbox, preferences } = useCourier();
  const [topics, setTopics] = useState<CourierUserPreferencesTopic[]>([]);
  const [preferencesError, setPreferencesError] = useState<string>();

  // Wait for sign-in, then load once.
  useEffect(() => {
    if (!auth.userId) return;

    inbox.registerFeeds(defaultFeeds());
    inbox.listenForUpdates().then(() => inbox.load());

    preferences
      .getUserPreferences()
      .then(result => setTopics(result.items))
      .catch((error: Error) => setPreferencesError(error.message));
    // Load once per signed-in user. inbox and preferences are new objects on every update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.userId]);

  const messages = inbox.feeds['all_messages'];

  return (
    <div style={{ display: 'grid', gap: 24, maxWidth: 560, fontSize: 14 }}>
      <section>
        <h2 style={{ fontSize: 16 }}>Messages · {inbox.totalUnreadCount ?? 0} unread</h2>
        {inbox.error && <p style={{ color: '#dc2626' }}>{inbox.error.message}</p>}
        <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          {messages?.messages.map(message => (
            <li
              key={message.messageId}
              style={{ padding: '10px 0', borderBottom: '1px solid rgb(127 127 127 / 0.15)', fontWeight: message.read ? 400 : 600 }}
            >
              {message.title}
              {!message.read && (
                <button type="button" onClick={() => inbox.readMessage(message)} style={{ marginLeft: 12 }}>
                  Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
        {messages?.canPaginate && (
          <button
            type="button"
            onClick={() => inbox.fetchNextPageOfMessages({ datasetId: 'all_messages' })}
            style={{ marginTop: 12 }}
          >
            Load more
          </button>
        )}
      </section>

      <section>
        <h2 style={{ fontSize: 16 }}>Preferences</h2>
        {preferencesError && <p style={{ color: '#dc2626' }}>{preferencesError}</p>}
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {topics.map(topic => (
            <li key={topic.topicId}>
              {topic.topicName}: {statusLabel(topic)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
