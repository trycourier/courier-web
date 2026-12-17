import { CourierClient, CourierProps } from "../client/courier-client";
import { AuthenticationListener } from '../shared/authentication-listener';
import { getCourierApiUrls } from '../types/courier-api-urls';
import { UUID } from "../utils/uuid";

/**
 * Courier is a singleton class that manages a shared Courier client instance and other resources.
 * UI components will automatically syncronize with this instance.
 * If you only need to call the Courier api, you should consider using the CourierClient directly.
 */
export class Courier {

  /**
   * The unique identifier for the Courier instance
   */
  public readonly id = UUID.nanoid();

  /**
   * The shared Courier instance
   */
  private static instance: Courier;

  /**
   * The Courier client instance
   */
  private instanceClient?: CourierClient;
  private instanceClientKey?: string;

  /**
   * Client's name reported in the user agent to the Courier backend.
   *
   * Other Courier SDKs calling APIs though the courier-js should set this property.
   */
  public courierUserAgentName?: string;

  /**
   * Client's version reported in the user agent to the Courier backend.
   *
   * Other Courier SDKs calling APIs though the courier-js should set this property.
   */
  public courierUserAgentVersion?: string;

  /**
   * The pagination limit (min: 1, max: 100)
   */
  private _paginationLimit = 24;

  public get paginationLimit(): number {
    return this._paginationLimit;
  }

  public set paginationLimit(value: number) {
    this._paginationLimit = Math.min(Math.max(value, 1), 100);
  }

  /**
   * Get the Courier client instance
   * @returns The Courier client instance or undefined if not signed in
   */
  public get client(): CourierClient | undefined {
    return this.instanceClient;
  }

  /**
   * The authentication listeners
   */
  private authenticationListeners: AuthenticationListener[] = [];

  /**
   * Get the shared Courier instance
   * @returns The shared Courier instance
   */
  public static get shared(): Courier {
    if (!Courier.instance) {
      Courier.instance = new Courier();
    }
    return Courier.instance;
  }

  /**
   * Sign in to Courier
   * @param options - The options for the Courier client
   */
  public signIn(props: CourierProps) {
    // Array order makes the fingerprint independent of the caller's object key order.
    const clientKey = JSON.stringify([
      props.userId, props.jwt, props.publicApiKey, props.tenantId, props.showLogs ?? false,
      getCourierApiUrls(props.apiUrls), this.courierUserAgentName, this.courierUserAgentVersion
    ]);

    if (this.instanceClient) {
      if (clientKey === this.instanceClientKey) {
        this.instanceClient.options.logger.debug('Sign in called with the same props. Keeping the current client.');
        return;
      }

      // Sign out any existing user.
      this.instanceClient.options.logger.warn('Sign in called but there is already a user signed in. Signing out the current user.');
      this.signOut();
    }

    // Instantiate the client.
    this.instanceClient = new CourierClient({
      ...props,
      courierUserAgentName: this.courierUserAgentName,
      courierUserAgentVersion: this.courierUserAgentVersion
    });
    this.instanceClientKey = clientKey;
    this.notifyAuthenticationListeners({ userId: props.userId });
  }

  /**
   * Sign out of Courier
   */
  public signOut() {
    // Stop Conversations' polling and timers, then close the socket client.
    this.instanceClient?.conversations.disconnect();
    this.instanceClient?.inbox.socket?.close();

    // Clear the client.
    this.instanceClient = undefined;
    this.instanceClientKey = undefined;
    this.notifyAuthenticationListeners({ userId: undefined });
  }

  /**
   * Register a callback to be notified of authentication state changes
   * @param callback - Function to be called when authentication state changes
   * @returns AuthenticationListener instance that can be used to remove the listener
   */
  public addAuthenticationListener(callback: (props: { userId?: string }) => void): AuthenticationListener {
    this.instanceClient?.options.logger.info('Adding authentication listener');
    const listener = new AuthenticationListener(callback);
    this.authenticationListeners.push(listener);
    return listener;
  }

  /**
   * Unregister an authentication state change listener
   * @param listener - The AuthenticationListener instance to remove
   */
  public removeAuthenticationListener(listener: AuthenticationListener) {
    this.instanceClient?.options.logger.info('Removing authentication listener');
    this.authenticationListeners = this.authenticationListeners.filter(l => l !== listener);
  }

  /**
   * Notify all authentication listeners
   * @param props - The props to notify the listeners with
   */
  private notifyAuthenticationListeners(props: { userId?: string }) {
    this.authenticationListeners.forEach(listener => listener.callback(props));
  }

}
