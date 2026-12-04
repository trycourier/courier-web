import fetchMock from 'jest-fetch-mock';
import { Courier } from '../shared/courier';
import { CourierProps } from '../client/courier-client';
import { AuthenticationListener } from '../shared/authentication-listener';
import { getCourierApiUrlsForRegion } from '../types/courier-api-urls';
import { InboxMessageEvent } from '../types/socket/protocol/messages';

const TEST_API_URLS = {
  courier: { rest: 'https://api.test', graphql: 'https://api.test/q' },
  inbox: { graphql: 'https://inbox.test/q', webSocket: 'wss://realtime.test' }
};

describe('Shared Courier instance', () => {
  let authListeners: AuthenticationListener[] = [];

  const addAuthenticationListener = (callback: (props: { userId?: string }) => void) => {
    const listener = Courier.shared.addAuthenticationListener(callback);
    authListeners.push(listener);
    return listener;
  };

  const signInProps = (override: Partial<CourierProps> = {}): CourierProps => ({
    userId: 'test-user',
    jwt: 'test-jwt',
    tenantId: 'test-tenant',
    publicApiKey: 'test-public-api-key',
    apiUrls: TEST_API_URLS,
    ...override
  });

  beforeEach(() => {
    fetchMock.resetMocks();
    fetchMock.doMock();
    fetchMock.mockResponse(JSON.stringify({ data: {} }));
    Courier.shared.signOut();
  });

  afterEach(() => {
    authListeners.forEach(listener => listener.remove());
    authListeners = [];
    Courier.shared.signOut();
    fetchMock.dontMock();
  });

  it('should notify auth listeners when signing in and out', () => {
    let authState: { userId?: string } | undefined;

    addAuthenticationListener((props) => {
      authState = props;
    });

    Courier.shared.signIn({ userId: 'test-user' });
    expect(authState).toEqual({ userId: 'test-user' });

    Courier.shared.signOut();
    expect(authState).toEqual({ userId: undefined });
  });

  it('should only call active listeners when message is received', () => {
    const listener1Calls = jest.fn();
    const listener2Calls = jest.fn();

    // Sign in, add a listener, close the connection
    Courier.shared.signIn({ userId: 'test-user-1' });
    const socket1 = Courier.shared.client?.inbox.socket!;
    socket1.addMessageEventListener(listener1Calls);

    // Sign in again (creates new socket client and will call close() on the first client)
    Courier.shared.signIn({ userId: 'test-user-2' });
    const socket2 = Courier.shared.client?.inbox.socket!;
    socket2.addMessageEventListener(listener2Calls);

    // Simulate receiving a message on second socket client
    socket2.onMessageReceived({
      event: InboxMessageEvent.NewMessage,
      data: { messageId: '2', created: '2024-01-02' }
    });

    expect(socket1).not.toBe(socket2);

    // Only the second listener should be called
    expect(listener1Calls).toHaveBeenCalledTimes(0);
    expect(listener2Calls).toHaveBeenCalledTimes(1);
  });

  it('keeps the current client and avoids another inbox load when signing in with identical props', async () => {
    const inboxLoads: Promise<unknown>[] = [];
    const authListener = jest.fn((props: { userId?: string }) => {
      if (props.userId) {
        inboxLoads.push(Courier.shared.client!.inbox.getMessages());
      }
    });
    addAuthenticationListener(authListener);

    Courier.shared.signIn(signInProps());
    const client = Courier.shared.client!;
    const connectionId = client.options.connectionId;
    const closeSpy = jest.spyOn(client.inbox.socket, 'close');

    Courier.shared.signIn(signInProps({
      apiUrls: {
        courier: { ...TEST_API_URLS.courier },
        inbox: { ...TEST_API_URLS.inbox }
      }
    }));

    expect(Courier.shared.client).toBe(client);
    expect(Courier.shared.client?.options.connectionId).toBe(connectionId);
    expect(authListener).toHaveBeenCalledTimes(1);
    expect(closeSpy).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await Promise.all(inboxLoads);
  });

  it('signs out and creates a new client for a different user', () => {
    const authListener = jest.fn();
    addAuthenticationListener(authListener);

    Courier.shared.signIn({ userId: 'test-user-1', jwt: 'test-jwt' });
    const firstClient = Courier.shared.client!;
    const closeSpy = jest.spyOn(firstClient.inbox.socket, 'close');

    Courier.shared.signIn({ userId: 'test-user-2', jwt: 'test-jwt' });

    expect(Courier.shared.client).not.toBe(firstClient);
    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(authListener).toHaveBeenNthCalledWith(2, { userId: undefined });
    expect(authListener).toHaveBeenNthCalledWith(3, { userId: 'test-user-2' });
  });

  it.each([
    ['tenantId', signInProps({ tenantId: 'other-tenant' })],
    ['API URL', signInProps({ apiUrls: getCourierApiUrlsForRegion('eu') })],
    ['publicApiKey', signInProps({ publicApiKey: 'other-public-api-key' })]
  ])('creates a new client when %s changes', (_changedProp, nextProps) => {
    Courier.shared.signIn(signInProps());
    const firstClient = Courier.shared.client;

    Courier.shared.signIn(nextProps);

    expect(Courier.shared.client).not.toBe(firstClient);
  });

  it.each([
    [
      'the JWT changes for the same user',
      { userId: 'test-user', jwt: 'old-jwt', tenantId: 'test-tenant' },
      { userId: 'test-user', jwt: 'new-jwt', tenantId: 'test-tenant' }
    ],
    [
      'the first JWT is added',
      { userId: 'test-user', tenantId: 'test-tenant' },
      { userId: 'test-user', jwt: 'new-jwt', tenantId: 'test-tenant' }
    ]
  ])('creates a new client and notifies listeners when %s', (_case, initialProps, nextProps) => {
    const authListener = jest.fn();
    addAuthenticationListener(authListener);

    Courier.shared.signIn(initialProps);
    const firstClient = Courier.shared.client!;
    const firstConnectionId = firstClient.options.connectionId;
    authListener.mockClear();

    Courier.shared.signIn(nextProps);

    expect(Courier.shared.client).not.toBe(firstClient);
    expect(Courier.shared.client?.options.connectionId).not.toBe(firstConnectionId);
    expect(Courier.shared.client?.options.jwt).toBe('new-jwt');
    expect(authListener).toHaveBeenCalledTimes(2);
    expect(authListener).toHaveBeenNthCalledWith(1, { userId: undefined });
    expect(authListener).toHaveBeenNthCalledWith(2, { userId: 'test-user' });
  });
});
