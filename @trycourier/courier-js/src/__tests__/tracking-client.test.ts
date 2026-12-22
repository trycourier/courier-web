import { correlationTag, issueUserToken, sendE2ECredentials, sendMessage, waitForTaggedInboxMessage } from './send-api';
import { describeLive, env, getClient } from './utils';

describeLive('TrackingClient', () => {
  const courierClient = getClient();

  it('should post inbound courier successfully', async () => {
    const result = await courierClient.tracking.postInboundCourier({
      clientKey: env('CLIENT_KEY'),
      event: 'test_event',
      messageId: crypto.randomUUID(),
      type: 'track',
      properties: {
        foo: 'bar'
      }
    });

    expect(result).toBeDefined();
    expect(result.messageId).toBeDefined();
  });

  // A hardcoded tracking url stops resolving once its message ages out, so mint one per run:
  // send a message with an action, then post to that action's event-tracking url.
  const credentials = sendE2ECredentials();
  (credentials ? it : it.skip)('should post tracking url successfully', async () => {
    const userId = credentials!.userId;
    const tag = correlationTag();
    await sendMessage(credentials!, {
      to: { user_id: userId },
      content: {
        version: '2022-01-01',
        elements: [
          { type: 'text', content: `Tracking url test (${tag}).` },
          { type: 'action', content: 'Open', href: 'https://example.com' },
        ],
      },
      routing: { method: 'single', channels: ['inbox'] },
      metadata: { tags: [tag] },
    });

    const recipient = getClient(undefined, { userId, jwt: await issueUserToken(credentials!, userId) });
    const message = await waitForTaggedInboxMessage(recipient, tag);
    const { trackingHref, trackingId } = message.actions?.[0]?.data ?? {};
    expect(trackingHref).toBeDefined();
    expect(trackingId).toBeDefined();

    // The action's href is the /r/ redirect link; /t/ on the same host records an event.
    await courierClient.tracking.postTrackingUrl({
      url: new URL(`/t/${trackingId}`, trackingHref).toString(),
      event: 'CLICKED'
    });
  }, 420_000);
});
