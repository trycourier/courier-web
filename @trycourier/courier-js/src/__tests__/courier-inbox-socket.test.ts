import { CourierClientOptions } from "../client/courier-client";
import { CourierInboxSocket } from "../socket/courier-inbox-socket";
import { CourierSocket } from "../socket/courier-socket";
import { Logger } from "../utils/logger";
import { CourierApiUrls } from "../types/courier-api-urls";
import WebSocketServer from "jest-websocket-mock";
import { ClientAction, ClientMessageEnvelope, ConfigResponseEnvelope, InboxMessageEvent, InboxMessageEventEnvelope, ServerAction, ServerActionEnvelope, ServerResponse } from "../types/socket/protocol/messages";
import { UUID } from "../utils/uuid";
import { CourierUserAgent } from "../utils/courier-user-agent";

const nanoidSpy = jest.spyOn(UUID, 'nanoid');

const WEB_SOCKET_URL = 'ws://localhost:8080';

// Override the ping intervals to make the tests run faster.
// Fake timers don't work well with jest-websocket-mock,
// since the underlying socket-mock calls setTimeout frequently.
const PING_INTERVAL_MILLIS = 250;
const SERVER_PING_INTERVAL_SECONDS = 0.5;

const API_URLS: CourierApiUrls = {
  inbox: {
    webSocket: WEB_SOCKET_URL,
    graphql: '',
  },
  courier: {
    rest: '',
    graphql: '',
  }
};

const CONNECTION_ID = 'test';
const USER_AGENT_CLIENT_NAME = "test-sdk";
const USER_AGENT_CLIENT_VERSION = "test-sdk-version";

const courierUserAgent = new CourierUserAgent(
  CONNECTION_ID,
  USER_AGENT_CLIENT_NAME,
  USER_AGENT_CLIENT_VERSION
);

const OPTIONS: CourierClientOptions = {
  accessToken: 'test',
  connectionId: CONNECTION_ID,
  userId: 'test',
  logger: new Logger(false),
  apiUrls: API_URLS,
  courierUserAgent
};

const TID_1 = 'test-tid-1';
const TID_2 = 'test-tid-2';
const TID_3 = 'test-tid-3';
const TID_4 = 'test-tid-4';

let mockServer: WebSocketServer;

describe('CourierInboxSocket', () => {
  beforeEach(() => {
    mockServer = new WebSocketServer(WEB_SOCKET_URL, { jsonProtocol: true });
    jest.clearAllMocks();
  });

  afterEach(() => {
    mockServer.close();
  });

  describe('onOpen', () => {
    it('should send get-config and subscribe requests', async () => {
      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;

      expect(socket.isOpen).toBe(true);

      await expect(mockServer).toReceiveMessage({
        action: 'get-config',
        tid: expect.any(String),
      });

      await expect(mockServer).toReceiveMessage({
        action: 'subscribe',
        tid: expect.any(String),
        data: {
          channel: 'test',
          event: '*',
        },
      });
    });

    it('should send a subscribe request with an accountId if a sub-tenant ID is specified', async () => {
      const subTenantId = 'test-sub-tenant-id';
      const socket = new CourierInboxSocket({ ...OPTIONS, tenantId: subTenantId });

      socket.connect();
      await mockServer.connected;

      await expect(mockServer).toReceiveMessage({
        action: 'get-config',
        tid: expect.any(String),
      });

      await expect(mockServer).toReceiveMessage({
        action: 'subscribe',
        tid: expect.any(String),
        data: {
          channel: 'test',
          event: '*',
          accountId: subTenantId,
        },
      });
    });
  });

  describe('onMessageReceived', () => {
    it('should send a pong response to a ping action', async () => {
      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;
      await expectOpeningMessages(mockServer);

      const ping: ServerActionEnvelope = {
        action: ServerAction.Ping,
        tid: TID_1,
      };
      mockServer.send(ping);

      await expect(mockServer).toReceiveMessage({
        action: ClientAction.Pong,
        tid: TID_1,
      });
    });

    it('should set and use ping interval from the server', async () => {
      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;
      await expectOpeningMessages(mockServer);

      const response: ConfigResponseEnvelope = {
        response: 'config',
        tid: expect.any(String),
        data: {
          pingInterval: SERVER_PING_INTERVAL_SECONDS,
          maxOutstandingPings: 3,
        },
      };
      mockServer.send(response);

      await new Promise((resolve) => setTimeout(resolve, SERVER_PING_INTERVAL_SECONDS * 1000));

      // expect(...).toReceiveMessage() expects the message to be received within 1000ms.
      // https://www.npmjs.com/package/jest-websocket-mock#run-assertions-on-received-messages
      await expect(mockServer).toReceiveMessage({
        action: ClientAction.Ping,
        tid: expect.any(String),
      });
    });

    it('should call message event listeners when an inbox message event is received', async () => {
      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;
      await expectOpeningMessages(mockServer);

      const listener = jest.fn();
      const listener2 = jest.fn();
      socket.addMessageEventListener(listener);
      socket.addMessageEventListener(listener2);

      const messageEvent: InboxMessageEventEnvelope = {
        event: InboxMessageEvent.NewMessage,
        data: {
          messageId: 'test-message-id',
          data: {
            test: 'test-data',
          },
        },
      };
      mockServer.send(messageEvent);

      const messageEventWithCreatedTime = {
        ...messageEvent,
        data: {
          ...messageEvent.data,
          created: expect.any(String),
        },
      };

      expect(listener).toHaveBeenCalledWith(messageEventWithCreatedTime);
      expect(listener2).toHaveBeenCalledWith(messageEventWithCreatedTime);
    });

    it('should allow listeners to be removed via cleanup function', async () => {
      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;
      await expectOpeningMessages(mockServer);

      const listener1 = jest.fn();
      const listener2 = jest.fn();

      const remove1 = socket.addMessageEventListener(listener1);
      socket.addMessageEventListener(listener2);

      // Send a message event
      const messageEvent: InboxMessageEventEnvelope = {
        event: InboxMessageEvent.NewMessage,
        data: { messageId: 'test-1', created: '2024-01-01' },
      };
      mockServer.send(messageEvent);

      // Both listeners should be called
      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledTimes(1);

      // Remove first listener
      remove1();

      // Send another message event
      const messageEvent2: InboxMessageEventEnvelope = {
        event: InboxMessageEvent.NewMessage,
        data: { messageId: 'test-2', created: '2024-01-02' },
      };
      mockServer.send(messageEvent2);

      // Only listener2 should be called
      expect(listener1).toHaveBeenCalledTimes(1); // Still 1
      expect(listener2).toHaveBeenCalledTimes(2); // Now 2
    });
  });

  describe('addMessageEventListener', () => {
    it('should return a remove function and allow removing the same listener multiple times without throwing', () => {
      const socket = new CourierInboxSocket(OPTIONS);
      const listener = jest.fn();
      const removeListener = socket.addMessageEventListener(listener);

      expect((socket as any).messageEventListeners.length).toBe(1);

      removeListener();
      expect((socket as any).messageEventListeners.length).toBe(0);

      // Second call is a no-op and does not throw
      removeListener();
      expect((socket as any).messageEventListeners.length).toBe(0);
    });
  });

  describe('onClose', () => {
    it('should stop pinging the server', async () => {
      (CourierInboxSocket as any)['DEFAULT_PING_INTERVAL_MILLIS'] = PING_INTERVAL_MILLIS;

      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;
      await expectOpeningMessages(mockServer);

      // Wait for the ping to be sent
      await new Promise((resolve) => setTimeout(resolve, PING_INTERVAL_MILLIS));

      await expect(mockServer).toReceiveMessage({
        action: ClientAction.Ping,
        tid: expect.any(String),
      });

      socket.close();
      await mockServer.closed;

      // Wait enough time for the ping interval to pass and verify no ping messages are sent
      await new Promise((resolve) => setTimeout(resolve, PING_INTERVAL_MILLIS));

      // Check that the socket is closed
      expect(socket.isOpen).toBe(false);

      // Verify no new pings were received by the server after closing
      const receivedMessages = mockServer.messages;
      const pingMessages = receivedMessages.filter((message: any) => (message as ClientMessageEnvelope).action === ClientAction.Ping);

      // Just the 1st ping (before the socket was closed)
      expect(pingMessages).toHaveLength(1)
    });
  });

  describe('reconnecting', () => {
    const NEW_MESSAGE = { event: InboxMessageEvent.NewMessage, messageId: 'm1', data: { messageId: 'm1' } };

    const waitFor = async (condition: () => boolean) => {
      for (let i = 0; i < 100 && !condition(); i++) {
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      expect(condition()).toBe(true);
    };

    const defaultBackoff = (CourierSocket as any)['BACKOFF_INTERVALS_IN_MILLIS'];
    let socket: CourierInboxSocket;

    beforeEach(() => {
      (CourierSocket as any)['BACKOFF_INTERVALS_IN_MILLIS'] = [100, 100, 100, 100, 100];
    });

    afterEach(() => {
      // Otherwise it reconnects to the next test's server.
      socket.close();
      (CourierSocket as any)['BACKOFF_INTERVALS_IN_MILLIS'] = defaultBackoff;
    });

    it('should keep delivering messages after the connection drops and is retried', async () => {
      socket = new CourierInboxSocket(OPTIONS);
      const messageListener = jest.fn();
      const reconnectListener = jest.fn();
      socket.addMessageEventListener(messageListener);
      socket.addReconnectListener(reconnectListener);

      socket.connect();
      await mockServer.connected;
      expect(reconnectListener).not.toHaveBeenCalled();

      mockServer.close({ code: 1006, reason: '', wasClean: false });
      mockServer = new WebSocketServer(WEB_SOCKET_URL, { jsonProtocol: true });
      await waitFor(() => socket.isOpen);

      mockServer.send(NEW_MESSAGE);
      expect(messageListener).toHaveBeenCalledTimes(1);
      expect(reconnectListener).toHaveBeenCalledTimes(1);
    });

    it('should report a connection that only succeeds on a retry, since messages were missed', async () => {
      mockServer.close();
      socket = new CourierInboxSocket(OPTIONS);
      const reconnectListener = jest.fn();
      socket.addReconnectListener(reconnectListener);

      await expect(socket.connect()).rejects.toBeDefined();
      mockServer = new WebSocketServer(WEB_SOCKET_URL, { jsonProtocol: true });
      await waitFor(() => socket.isOpen);

      expect(reconnectListener).toHaveBeenCalledTimes(1);
    });

    it('should not report a reconnect when the application closes the socket and connects again', async () => {
      socket = new CourierInboxSocket(OPTIONS);
      socket.connect();
      await mockServer.connected;
      socket.close();
      await waitFor(() => (socket as any).webSocket.readyState === WebSocket.CLOSED);

      const reconnectListener = jest.fn();
      socket.addReconnectListener(reconnectListener);
      socket.connect();
      await waitFor(() => socket.isOpen);

      expect(reconnectListener).not.toHaveBeenCalled();
    });

    it('should keep delivering messages after the server asks the client to reconnect', async () => {
      socket = new CourierInboxSocket(OPTIONS);
      const messageListener = jest.fn();
      const reconnectListener = jest.fn();
      socket.addMessageEventListener(messageListener);
      socket.addReconnectListener(reconnectListener);

      socket.connect();
      await mockServer.connected;

      mockServer.send({ event: 'reconnect', retryAfter: 0.1, code: 1012, message: 'Server is going away!' });
      expect(socket.isOpen).toBe(false);
      await waitFor(() => socket.isOpen);

      mockServer.send(NEW_MESSAGE);
      expect(messageListener).toHaveBeenCalledTimes(1);
      expect(reconnectListener).toHaveBeenCalledTimes(1);
    });

    it('should remove listeners when the application closes the socket', async () => {
      socket = new CourierInboxSocket(OPTIONS);
      const messageListener = jest.fn();
      const reconnectListener = jest.fn();
      socket.addMessageEventListener(messageListener);
      socket.addReconnectListener(reconnectListener);

      socket.connect();
      await mockServer.connected;
      socket.close();
      await waitFor(() => (socket as any).webSocket.readyState === WebSocket.CLOSED);

      socket.connect();
      await waitFor(() => socket.isOpen);

      mockServer.send(NEW_MESSAGE);
      expect(messageListener).not.toHaveBeenCalled();
      expect(reconnectListener).not.toHaveBeenCalled();
    });

    it('should ignore a late close event from a connection that has been replaced', async () => {
      socket = new CourierInboxSocket(OPTIONS);
      socket.connect();
      await mockServer.connected;
      const replaced = (socket as any).webSocket as WebSocket;

      mockServer.send({ event: 'reconnect', retryAfter: 0.05, code: 1012, message: 'Server is going away!' });
      await waitFor(() => socket.isOpen);

      const retrySpy = jest.spyOn(socket as any, 'retryConnection');
      const onCloseSpy = jest.spyOn(socket, 'onClose');
      replaced.dispatchEvent(Object.assign(new Event('close'), { code: 1006, reason: '' }));

      expect(retrySpy).not.toHaveBeenCalled();
      expect(onCloseSpy).not.toHaveBeenCalled();
    });
  });

  describe('ping/pong behavior', () => {
    it('should send a ping request on the default interval after the connection is opened', async () => {
      (CourierInboxSocket as any)['DEFAULT_PING_INTERVAL_MILLIS'] = PING_INTERVAL_MILLIS;

      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;
      await expectOpeningMessages(mockServer);

      // Wait for the ping to be sent
      await new Promise((resolve) => setTimeout(resolve, PING_INTERVAL_MILLIS));

      await expect(mockServer).toReceiveMessage({
        action: 'ping',
        tid: expect.any(String),
      });
    });

    it('should close the connection if the default max outstanding pings is reached', async () => {
      (CourierInboxSocket as any)['DEFAULT_PING_INTERVAL_MILLIS'] = PING_INTERVAL_MILLIS;
      (CourierInboxSocket as any)['DEFAULT_MAX_OUTSTANDING_PINGS'] = 1;

      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;
      await expectOpeningMessages(mockServer);

      // Wait for the first ping to be sent
      await new Promise((resolve) => setTimeout(resolve, PING_INTERVAL_MILLIS));
      expect(mockServer).toReceiveMessage({
        action: ClientAction.Ping,
        tid: expect.any(String),
      });

      // Wait until we're ready to send the second ping and assert the connection closes
      // since max outstanding pings has been reached.
      await new Promise((resolve) => setTimeout(resolve, PING_INTERVAL_MILLIS));
      expect(socket.isOpen).toBe(false);
      await expect(mockServer.closed).resolves.toBeUndefined();
    });

    it('should close the connection if the server-configured max outstanding pings is reached', async () => {
      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;
      await expectOpeningMessages(mockServer);

      const response: ConfigResponseEnvelope = {
        response: 'config',
        tid: expect.any(String),
        data: {
          pingInterval: SERVER_PING_INTERVAL_SECONDS,
          maxOutstandingPings: 1,
        },
      };
      mockServer.send(response);

      await new Promise((resolve) => setTimeout(resolve, SERVER_PING_INTERVAL_SECONDS * 1000));
      expect(mockServer).toReceiveMessage({
        action: ClientAction.Ping,
        tid: expect.any(String),
      });

      // Wait until we're ready to send the second ping and assert the connection closes
      // since max outstanding pings has been reached.
      await new Promise((resolve) => setTimeout(resolve, SERVER_PING_INTERVAL_SECONDS * 1000));
      expect(socket.isOpen).toBe(false);
      await expect(mockServer.closed).resolves.toBeUndefined();
    });

    it('should reset outstanding pings when a pong is received', async () => {
      (CourierInboxSocket as any)['DEFAULT_PING_INTERVAL_MILLIS'] = PING_INTERVAL_MILLIS;
      (CourierInboxSocket as any)['DEFAULT_MAX_OUTSTANDING_PINGS'] = 2;

      const socket = new CourierInboxSocket(OPTIONS);

      socket.connect();
      await mockServer.connected;
      await expectOpeningMessages(mockServer);

      // Ping #1 received (but not responded to)
      // Mock nanoid just before it's called (and for all subsequent calls)
      // since other methods will use nanoid between these calls.
      nanoidSpy.mockReturnValue(TID_1);
      await new Promise((resolve) => setTimeout(resolve, PING_INTERVAL_MILLIS));
      expect(mockServer).toReceiveMessage({
        action: ClientAction.Ping,
        tid: TID_1,
      });

      // Ping #2 received
      nanoidSpy.mockReturnValue(TID_2);
      await new Promise((resolve) => setTimeout(resolve, PING_INTERVAL_MILLIS));
      expect(mockServer).toReceiveMessage({
        action: ClientAction.Ping,
        tid: TID_2,
      });

      // Respond to ping #2 (resets outstanding pings)
      mockServer.send({
        response: ServerResponse.Pong,
        tid: TID_2,
      });

      // Ping #3 received (but not responded to)
      nanoidSpy.mockReturnValue(TID_3);
      await new Promise((resolve) => setTimeout(resolve, PING_INTERVAL_MILLIS));
      expect(mockServer).toReceiveMessage({
        action: ClientAction.Ping,
        tid: TID_3,
      });

      // Ping #4 received (but not responded to)
      // Socket didn't close since there's only been one missed ping (#3) since the last pong (#2).
      nanoidSpy.mockReturnValue(TID_4);
      await new Promise((resolve) => setTimeout(resolve, PING_INTERVAL_MILLIS));
      expect(mockServer).toReceiveMessage({
        action: ClientAction.Ping,
        tid: TID_4,
      });

      // Respond to ping #4
      mockServer.send({
        response: ServerResponse.Pong,
        tid: TID_4,
      });

      expect(socket.isOpen).toBe(true);
    });
  });
});

/** Messages sent by the client when the connection is opened. */
async function expectOpeningMessages(server: WebSocketServer): Promise<void> {
  await expect(server).toReceiveMessage(expect.objectContaining({ action: 'get-config' }));
  await expect(server).toReceiveMessage(expect.objectContaining({ action: 'subscribe' }));
}
