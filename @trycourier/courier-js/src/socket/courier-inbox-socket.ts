import { CourierClientOptions } from '../client/courier-client';
import { ClientAction, ClientMessageEnvelope, Config, ConfigResponseEnvelope, InboxMessageEvent, InboxMessageEventEnvelope, ServerAction, ServerActionEnvelope, ServerMessage, ServerResponseEnvelope } from '../types/socket/protocol/messages';
import { CLOSE_CODE_NORMAL_CLOSURE } from '../types/socket/protocol/errors';
import { UUID } from '../utils/uuid';
import { CourierSocket } from './courier-socket';
import { TransactionManager } from './courier-inbox-transaction-manager';
import { fixMessageEventEnvelope } from './inbox-message-utils';

/** Application-layer implementation of the Courier WebSocket API for Inbox messages. */
export class CourierInboxSocket extends CourierSocket {
  /**
   * The default interval in milliseconds at which to send a ping message to the server
   * if no other message has been received from the server.
   *
   * Fallback when the server does not provide a config.
   */
  private static readonly DEFAULT_PING_INTERVAL_MILLIS = 60_000; // 1 minute

  /**
   * The default maximum number of outstanding pings before the client should
   * close the connection and retry connecting.
   *
   * Fallback when the server does not provide a config.
   */
  private static readonly DEFAULT_MAX_OUTSTANDING_PINGS = 3;

  /**
   * The interval ID for the ping interval.
   *
   * @see https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval
   */
  private pingIntervalId: number | null = null;

  /**
   * The list of message event listeners, called when a message event is received
   * from the Courier WebSocket server.
   */
  private messageEventListeners: ((message: InboxMessageEventEnvelope) => void)[] = [];

  /** Listeners called each time the socket opens after a stretch of being disconnected. */
  private reconnectListeners: (() => void)[] = [];

  /**
   * Whether a connection has been lost, or couldn't be made, since the socket was last open.
   * Messages sent in the meantime are never delivered over the socket.
   */
  private hasMissedMessages: boolean = false;

  /** Server-provided configuration for the client. */
  private config: Config | null = null;

  /**
   * The transaction manager, used to track outstanding requests and responses.
   */
  private readonly pingTransactionManager: TransactionManager = new TransactionManager();

  constructor(options: CourierClientOptions) {
    super(options);
  }

  public onOpen(_: Event): Promise<void> {
    // Clear any outstanding pings from the previous connection before starting to ping.
    this.pingTransactionManager.clearOutstandingRequests();
    this.restartPingInterval();

    // Send a request for the client's configuration.
    this.sendGetConfig();

    // Subscribe to all events for the user.
    this.sendSubscribe();

    if (this.hasMissedMessages) {
      this.hasMissedMessages = false;
      for (const listener of [...this.reconnectListeners]) {
        listener();
      }
    }

    return Promise.resolve();
  }

  public onMessageReceived(data: ServerMessage): Promise<void> {
    // ServerActionEnvelope
    // Respond to pings.
    if ('action' in data && data.action === ServerAction.Ping) {
      const envelope: ServerActionEnvelope = data as ServerActionEnvelope;
      this.sendPong(envelope);
    }

    // ServerResponseEnvelope
    // Track pongs.
    if ('response' in data && data.response === 'pong') {
      const envelope: ServerResponseEnvelope = data as ServerResponseEnvelope;

      // Keep track of the pong response and clear out any outstanding pings.
      // We only need to keep track of the most recent missed pings.
      this.pingTransactionManager.addResponse(envelope.tid, envelope);
      this.pingTransactionManager.clearOutstandingRequests();
    }

    // ConfigResponseEnvelope
    // Update the client's config.
    if ('response' in data && data.response === 'config') {
      const envelope: ConfigResponseEnvelope = data as ConfigResponseEnvelope;
      this.setConfig(envelope.data);
    }

    // InboxMessageEventEnvelope
    // Handle message events, calling all registered listeners.
    if ('event' in data && CourierInboxSocket.isInboxMessageEvent(data.event)) {
      const envelope: InboxMessageEventEnvelope = data as InboxMessageEventEnvelope;
      const fixedEnvelope = fixMessageEventEnvelope(envelope);
      for (const listener of this.messageEventListeners) {
        listener(fixedEnvelope);
      }
    }

    // Restart the ping interval if a message is received from the server.
    this.restartPingInterval();

    return Promise.resolve();
  }

  /**
   * Closes the connection for good and removes every listener.
   *
   * Listeners are removed here rather than in {@link onClose}, which also runs when a
   * connection drops and is about to be retried. They have to survive that, or messages
   * sent after the reconnect reach the browser with nothing listening for them.
   */
  public close(code?: number, reason?: string): void {
    super.close(code, reason);

    this.messageEventListeners = [];
    this.reconnectListeners = [];
    this.hasMissedMessages = false;
  }

  public onClose(_: CloseEvent): Promise<void> {
    // Cancel scheduled pings.
    this.clearPingInterval();

    // Clear any outstanding pings.
    this.pingTransactionManager.clearOutstandingRequests();

    return Promise.resolve();
  }

  public onError(_: Event): Promise<void> {
    return Promise.resolve();
  }

  /** Every lost or failed connection the application didn't ask for ends up here. */
  protected async retryConnection(suggestedBackoffTimeInMillis?: number): Promise<void> {
    this.hasMissedMessages = true;
    await super.retryConnection(suggestedBackoffTimeInMillis);
  }

  /**
   * Sends a subscribe message to the server.
   *
   * Subscribes to all events for the user.
   */
  public sendSubscribe(): void {
    const data: Record<string, any> = {
      channel: this.userId,
      event: '*',
    };

    // Set accountId to the sub-tenant ID if it is specified.
    if (this.subTenantId) {
      data.accountId = this.subTenantId;
    }

    const envelope: ClientMessageEnvelope = {
      tid: UUID.nanoid(),
      action: ClientAction.Subscribe,
      data,
    };

    this.send(envelope);
  }

  /**
   * Sends an unsubscribe message to the server.
   *
   * Unsubscribes from all events for the user.
   */
  public sendUnsubscribe(): void {
    const envelope: ClientMessageEnvelope = {
      tid: UUID.nanoid(),
      action: ClientAction.Unsubscribe,
      data: {
        channel: this.userId,
      },
    };

    this.send(envelope);
  }

  /**
   * Adds a message event listener, called when a message event is received
   * from the Courier WebSocket server.
   *
   * @param listener The listener function
   * @returns A function that can be called to remove this specific listener
   */
  public addMessageEventListener(listener: (message: InboxMessageEventEnvelope) => void): () => void {
    this.messageEventListeners.push(listener);

    // Return a function to remove this specific listener
    return () => {
      this.removeMessageEventListener(listener);
    };
  }

  /**
   * Adds a listener called each time a lost connection has been re-established.
   *
   * Messages sent while disconnected are not replayed, so this is the time to refetch.
   * It is not called for the first connection.
   *
   * @param listener The listener function
   * @returns A function that can be called to remove this specific listener
   */
  public addReconnectListener(listener: () => void): () => void {
    this.reconnectListeners.push(listener);

    return () => {
      this.reconnectListeners = this.reconnectListeners.filter(l => l !== listener);
    };
  }

  /**
   * Send a ping message to the server.
   *
   * ping/pong is implemented at the application layer since the browser's
   * WebSocket implementation does not support control-level ping/pong.
   */
  private sendPing(): void {
    if (this.pingTransactionManager.outstandingRequests.length >= this.maxOutstandingPings) {
      this.logger?.debug('Max outstanding pings reached, retrying connection.');
      this.closeAndRetry(CLOSE_CODE_NORMAL_CLOSURE, 'Max outstanding pings reached, retrying connection.');

      return;
    }

    const envelope: ClientMessageEnvelope = {
      tid: UUID.nanoid(),
      action: ClientAction.Ping,
    };

    this.send(envelope);
    this.pingTransactionManager.addOutstandingRequest(envelope.tid, envelope);
  }

  /**
   * Send a pong response to the server.
   *
   * ping/pong is implemented at the application layer since the browser's
   * WebSocket implementation does not support control-level ping/pong.
   */
  private sendPong(incomingMessage: ServerActionEnvelope): void {
    const response: ClientMessageEnvelope = {
      tid: incomingMessage.tid,
      action: ClientAction.Pong,
    };

    this.send(response);
  }

  /**
   * Send a request for the client's configuration.
   */
  private sendGetConfig(): void {
    const envelope: ClientMessageEnvelope = {
      tid: UUID.nanoid(),
      action: ClientAction.GetConfig,
    };

    this.send(envelope);
  }

  /**
   * Restart the ping interval, clearing the previous interval if it exists.
   */
  private restartPingInterval(): void {
    this.clearPingInterval();

    this.pingIntervalId = window.setInterval(() => {
      this.sendPing();
    }, this.pingInterval);
  }

  private clearPingInterval(): void {
    if (this.pingIntervalId) {
      window.clearInterval(this.pingIntervalId);
    }
  }

  private get pingInterval(): number {
    if (this.config) {
      // Server-provided ping interval is in seconds.
      return this.config.pingInterval * 1000;
    }

    return CourierInboxSocket.DEFAULT_PING_INTERVAL_MILLIS;
  }

  private get maxOutstandingPings(): number {
    if (this.config) {
      return this.config.maxOutstandingPings;
    }

    return CourierInboxSocket.DEFAULT_MAX_OUTSTANDING_PINGS;
  }

  private setConfig(config: Config): void {
    this.config = config;
  }

  /**
   * Remove the message event listener specified.
   *
   * This is the same listener function passed to {@link addMessageEventListener}.
   */
  private removeMessageEventListener(listener: (message: InboxMessageEventEnvelope) => void): void {
    const index = this.messageEventListeners.indexOf(listener);

    if (index > -1) {
      this.messageEventListeners.splice(index, 1);
    }
  }

  private static isInboxMessageEvent(event: string): event is InboxMessageEvent {
    return Object.values(InboxMessageEvent).includes(event as InboxMessageEvent);
  }
}
