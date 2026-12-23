import { Courier, InboxAction, InboxMessage, InboxMessageEvent, InboxMessageEventEnvelope } from "@trycourier/courier-js";
import { CourierGetInboxMessagesQueryFilter } from "@trycourier/courier-js";
import { CourierInboxDatasetFilter, CourierInboxFeed, InboxDataSet } from "../types/inbox-data-set";
import { CourierInboxDataset, filterIncludes, filterSelects } from "./inbox-dataset";
import { CourierInboxDataStoreListener } from "./datastore-listener";
import { copyInboxDataSet, copyMessage } from "../utils/utils";
import { getSessionKey } from "../utils/session-key";

/**
 * Snapshot of a single dataset's state for rollback purposes
 */
interface DatasetSnapshot {
  id: string;
  dataset: InboxDataSet;
}

/**
 * Snapshot of the entire datastore state for rollback purposes
 */
interface DatastoreSnapshot {
  datasets: DatasetSnapshot[];
  globalMessages: Map<string, InboxMessage>;
}

/**
 * Shared datastore for Inbox components.
 *
 * CourierInboxDatastore is a singleton. Use `CourierInboxDatastore.shared`
 * to access the shared instance.
 *
 * @public
 */
export class CourierInboxDatastore {
  private static readonly TAG = "CourierInboxDatastore";
  private static readonly OPEN_BATCH_DELAY_MS = 100;
  private static readonly OPEN_BATCH_MAX_SIZE = 50;

  /** How long after a change a response can still leave it out. The server indexes changes with a delay. */
  private static readonly CHANGE_SETTLE_MS = 3_000;

  private static instance: CourierInboxDatastore;

  private _datasets: Map<string, CourierInboxDataset> = new Map();
  private _listeners: CourierInboxDataStoreListener[] = [];
  private _removeMessageEventListener?: () => void;
  private _removeReconnectListener?: () => void;
  private _pendingOpenMessageIds = new Set<string>();
  private _openBatchTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Global message store is a map of Message ID to Message for all messages
   * that have been loaded.
   *
   * This acts as the source of truth to apply messages mutations to a message
   * given its ID and propagate those mutations to individual datasets.
   */
  private _globalMessages = new Map<string, InboxMessage>();

  /** Reads, archives and the like that the server hasn't answered yet. */
  private _pendingWrites = 0;

  /** Incremented when a message arrives or changes, so a refetch can tell that one did. */
  private _changeCount = 0;

  /** When that last happened, by `performance.now()`. */
  private _lastChangeAt = -Infinity;

  /** Identifies the latest reconnect. Work for an earlier one, user or set of feeds stops. */
  private _catchUpId = 0;

  /** Whose messages the datasets hold. See getSessionKey. */
  private _sessionKey?: string;

  /** Access CourierInboxDatastore through {@link CourierInboxDatastore.shared} */
  private constructor() { }

  /**
   * Instantiate the datastore with the feeds specified.
   *
   * Feeds are added to the datastore as datasets. Each feed has a respective
   * dataset. Existing datasets will be cleared before the feeds specified are added.
   *
   * @param feeds - The feeds with which to instantiate the datastore
   */
  public registerFeeds(feeds: CourierInboxFeed[]): void {
    const datasets = new Map<string, CourierInboxDatasetFilter>(
      feeds.flatMap(feed => feed.tabs).map(tab => [tab.datasetId, tab.filter])
    );

    this.createDatasetsFromFilters(datasets);
  }

  private createDatasetsFromFilters(filters: Map<string, CourierInboxDatasetFilter>): void {
    this.clearDatasets();

    for (let [id, filter] of filters) {
      const dataset = new CourierInboxDataset(id, filter);

      // Re-attach all existing listeners to the new dataset
      for (let listener of this._listeners) {
        dataset.addDatastoreListener(listener);
      }

      this._datasets.set(id, dataset);
    }
  }

  /**
   * Add a message to the datastore.
   *
   * The message will be added to any datasets for which it qualifies.
   *
   * @param message - The message to add
   */
  public addMessage(message: InboxMessage) {
    this.noteChange();

    // Add to global store
    this._globalMessages.set(message.messageId, message);

    // Add to all qualifying datasets
    for (let dataset of this._datasets.values()) {
      dataset.addMessage(message);
    }
  }

  private updateDatasetsWithMessageChange(beforeMessage: InboxMessage, afterMessage: InboxMessage) {
    for (let dataset of this._datasets.values()) {
      dataset.updateWithMessageChange(beforeMessage, afterMessage);
    }
  }

  /**
   * Collect the messages a bulk operation should mutate.
   *
   * Bulk operations can't decide this from `_globalMessages` alone. Loading
   * a dataset syncs its server results into the global store but never overwrites
   * an entry that is already there, so the global copy of a message can be more
   * advanced than the copy a dataset is showing — for example already archived by
   * an earlier archive-all, while the server still returns it as unarchived and a
   * reload puts it back into the inbox dataset.
   *
   * Selecting from the global store in that state skips the message, so the row
   * stays on screen and repeating the operation can never clear it. Including the
   * datasets' own copies makes the operation reconcile whatever is rendered.
   *
   * @param shouldInclude - predicate identifying messages the operation applies to
   * @returns one entry per message, preferring a dataset's copy over the global one
   */
  private collectMessagesForBulkUpdate(shouldInclude: (message: InboxMessage) => boolean): InboxMessage[] {
    const messagesById = new Map<string, InboxMessage>();

    for (const [messageId, message] of this._globalMessages.entries()) {
      if (shouldInclude(message)) {
        messagesById.set(messageId, message);
      }
    }

    // A dataset's copy wins: it is the state the listeners have been told about,
    // so it is the correct `before` for calculating the unread count change.
    for (const dataset of this._datasets.values()) {
      for (const message of dataset.toInboxDataset().messages) {
        if (shouldInclude(message)) {
          messagesById.set(message.messageId, message);
        }
      }
    }

    return Array.from(messagesById.values());
  }

  /**
   * Listen for real-time message updates from the Courier backend.
   *
   * If an existing WebSocket connection is open, it will be re-used. If not,
   * a new connection will be opened.
   */
  public async listenForUpdates() {
    const socket = Courier.shared.client?.inbox.socket;

    if (!socket) {
      Courier.shared.client?.options.logger?.info('CourierInbox socket not available');
      return;
    }

    try {
      // Remove any existing listener before adding a new one.
      // This both prevents multiple listeners from being added to the same WebSocket client
      // and makes sure the listener is on the current WebSocket client (rather than maintaining
      // one from a stale client).
      if (this._removeMessageEventListener) {
        this._removeMessageEventListener();
      }

      this._removeReconnectListener?.();

      this._removeMessageEventListener = socket.addMessageEventListener(event => this.handleMessageEvent(event));
      this._removeReconnectListener = socket.addReconnectListener(() => this.refreshAfterReconnect());

      // If the socket is already connecting or open, return early
      if (socket.isConnecting || socket.isOpen) {
        Courier.shared.client?.options.logger?.info(`Inbox socket already connecting or open for client ID: [${Courier.shared.client?.options.connectionId}]`);
        return;
      }

      // Connect to the socket. By default, the socket will subscribe to all events for the user after opening.
      await socket.connect();
      Courier.shared.client?.options.logger?.info(`Inbox socket connected for client ID: [${Courier.shared.client?.options.connectionId}]`);
    } catch (error) {
      Courier.shared.client?.options.logger?.error('Failed to connect socket:', error);
    }
  }

  /**
   * Fetch what was missed while the socket was disconnected, since the server doesn't replay it.
   *
   * Tabs whose messages have loaded are refetched. The rest only show a badge, so they only
   * need their count. A failure is logged and leaves what's on screen alone.
   */
  private async refreshAfterReconnect(): Promise<void> {
    const client = Courier.shared.client;
    if (!client?.options.userId) {
      return;
    }

    this.resetIfUserChanged();

    const catchUpId = ++this._catchUpId;
    const loadedDatasets = Array.from(this._datasets.values()).filter(dataset => dataset.hasLoaded);
    loadedDatasets.forEach(dataset => dataset.markGap());

    const logError = (error: unknown) => {
      client.options.logger?.error(`[${CourierInboxDatastore.TAG}] Failed to refresh after reconnecting:`, error);
    };

    await Promise.all([
      ...loadedDatasets.map(dataset => this.catchUp(catchUpId,
        isUnchanged => this.refreshDataset(dataset, isUnchanged)).catch(logError)),
      this.catchUp(catchUpId, isUnchanged => {
        const unloadedIds = Array.from(this._datasets.keys()).filter(id => !this._datasets.get(id)?.hasLoaded);
        return this.fetchUnreadCounts(unloadedIds, isUnchanged);
      }).catch(logError),
    ]);
  }

  /**
   * Refetch until a response is known to include every change made here.
   *
   * A response only says what the server knew when it answered. If a message arrives or is read
   * meanwhile, there's no telling whether the response and its unread count include that, so it's
   * dropped and fetched again once things settle. The screen stays live while this waits.
   */
  private async catchUp(
    catchUpId: number,
    refetch: (isUnchanged: () => boolean) => Promise<void>,
  ): Promise<void> {
    while (true) {
      await this.changesSettled();
      if (catchUpId !== this._catchUpId) {
        return;
      }

      const changeCount = this._changeCount;
      const isUnchanged = () => catchUpId === this._catchUpId && changeCount === this._changeCount;
      await refetch(isUnchanged);
      if (isUnchanged()) {
        return;
      }
    }
  }

  /** Resolves once the server has had time to apply every change made here. */
  private async changesSettled(): Promise<void> {
    while (true) {
      const waitMs = this._pendingWrites > 0
        ? CourierInboxDatastore.CHANGE_SETTLE_MS
        : this._lastChangeAt + CourierInboxDatastore.CHANGE_SETTLE_MS - performance.now();
      if (waitMs <= 0) {
        return;
      }
      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
  }

  /** Note that a message arrived or changed. Opening one doesn't count, since a refetch keeps opens. */
  private noteChange(): void {
    this._changeCount += 1;
    this._lastChangeAt = performance.now();
  }

  private async refreshDataset(dataset: CourierInboxDataset, isUnchanged: () => boolean): Promise<void> {
    const refreshed = await dataset.refresh(isUnchanged);
    if (!refreshed) {
      return;
    }

    // Overwrites, unlike a load: these can have been read or changed on another device.
    for (const message of refreshed.firstPage) {
      this._globalMessages.set(message.messageId, message);
    }

    // Archived on another device, say. The copy here is out of date, and the next event for the
    // message would bring it back.
    for (const { messageId } of refreshed.removed) {
      const isElsewhere = Array.from(this._datasets.values()).some(other => other.getMessage(messageId));
      if (!isElsewhere) {
        this._globalMessages.delete(messageId);
      }
    }
  }

  /**
   * Load unread counts for multiple tabs in a single GraphQL query.
   * This populates tab badges without loading messages.
   * @param tabIds - Array of tab IDs to load counts for
   */
  public async loadUnreadCountsForTabs(tabIds: string[]): Promise<void> {
    return this.fetchUnreadCounts(tabIds, () => true);
  }

  private async fetchUnreadCounts(tabIds: string[], canApply: () => boolean): Promise<void> {
    const client = Courier.shared.client;
    if (!client) {
      return;
    }

    // Build filters map for the specified tabs
    const filtersMap: Record<string, CourierGetInboxMessagesQueryFilter> = {};
    for (const tabId of tabIds) {
      const dataset = this._datasets.get(tabId);
      if (dataset) {
        filtersMap[tabId] = dataset.getFilter();
      }
    }

    if (Object.keys(filtersMap).length === 0) {
      return;
    }

    this.resetIfUserChanged();
    const sessionKey = this._sessionKey;

    const counts = await client.inbox.getUnreadCounts(filtersMap);

    // Another user's messages have started loading since. These counts aren't theirs.
    if (this._sessionKey !== sessionKey || !canApply()) {
      return;
    }

    // Update datasets with the fetched counts
    for (const [tabId, count] of Object.entries(counts)) {
      const dataset = this._datasets.get(tabId);

      // If datasets changed out while the request was in progress,
      // we'll update a dataset with the same ID, but otherwise pass through
      if (dataset) {
        dataset.setUnreadCount(count);
      }
    }
  }

  /**
   * Add a datastore listener, whose callbacks will be called in response to various message events.
   * @param listener - The listener instance to add
   */
  public addDataStoreListener(listener: CourierInboxDataStoreListener): void {
    this._listeners.push(listener);

    for (let dataset of this._datasets.values()) {
      dataset.addDatastoreListener(listener);
    }
  }

  /**
   * Remove a datastore listener.
   * @param listener - The listener instance to remove
   */
  public removeDataStoreListener(listener: CourierInboxDataStoreListener): void {
    this._listeners = this._listeners.filter(l => l !== listener);

    for (let dataset of this._datasets.values()) {
      dataset.removeDatastoreListener(listener);
    }
  }

  /**
   * Mark a message as read.
   * @param message - The message to mark as read
   */
  public async readMessage({ message }: { message: InboxMessage }): Promise<void> {
    // Don't mark as read if already read
    if (message.read) {
      return;
    }

    const beforeMessage = this._globalMessages.get(message.messageId);
    if (!beforeMessage) {
      return;
    }

    await this.executeWithRollback(async () => {
      // Mutate in global store
      const afterMessage = copyMessage(beforeMessage);
      afterMessage.read = CourierInboxDatastore.getISONow();
      this._globalMessages.set(message.messageId, afterMessage);

      // Update all datasets
      this.updateDatasetsWithMessageChange(beforeMessage, afterMessage);

      // Apply the read to the server
      await Courier.shared.client?.inbox.read({ messageId: message.messageId });
    });
  }

  /**
   * Mark a message as unread.
   * @param message - The message to mark as unread
   */
  public async unreadMessage({ message }: { message: InboxMessage }): Promise<void> {
    // Don't mark as unread if already unread
    if (!message.read) {
      return;
    }

    const beforeMessage = this._globalMessages.get(message.messageId);
    if (!beforeMessage) {
      return;
    }

    await this.executeWithRollback(async () => {
      // Mutate in global store
      const afterMessage = copyMessage(beforeMessage);
      afterMessage.read = undefined;
      this._globalMessages.set(message.messageId, afterMessage);

      // Update all datasets
      this.updateDatasetsWithMessageChange(beforeMessage, afterMessage);

      // Apply the unread to the server
      await Courier.shared.client?.inbox.unread({ messageId: message.messageId });
    });
  }

  /**
   * Mark a message as opened.
   *
   * The local state is updated optimistically and the server call is
   * batched: multiple opens arriving within a short window
   * are collected and flushed as a single GraphQL request.
   *
   * @param message - The message to mark as opened
   */
  public openMessage({ message }: { message: InboxMessage }): void {
    if (message.opened) {
      return;
    }

    const beforeMessage = this._globalMessages.get(message.messageId);
    if (!beforeMessage || beforeMessage.opened) {
      return;
    }

    // Optimistic update
    const afterMessage = copyMessage(beforeMessage);
    afterMessage.opened = CourierInboxDatastore.getISONow();
    this._globalMessages.set(message.messageId, afterMessage);
    this.updateDatasetsWithMessageChange(beforeMessage, afterMessage);

    // Queue for batched server call
    this._pendingOpenMessageIds.add(message.messageId);
    this.scheduleBatchOpen();
  }

  private scheduleBatchOpen(): void {
    if (this._openBatchTimer !== null) {
      clearTimeout(this._openBatchTimer);
    }

    this._openBatchTimer = setTimeout(() => {
      this.flushBatchOpen();
    }, CourierInboxDatastore.OPEN_BATCH_DELAY_MS);
  }

  private async flushBatchOpen(): Promise<void> {
    this._openBatchTimer = null;

    const messageIds = Array.from(this._pendingOpenMessageIds);
    this._pendingOpenMessageIds.clear();

    if (messageIds.length === 0) return;

    const maxSize = CourierInboxDatastore.OPEN_BATCH_MAX_SIZE;
    const chunks: string[][] = [];
    for (let i = 0; i < messageIds.length; i += maxSize) {
      chunks.push(messageIds.slice(i, i + maxSize));
    }

    const sessionKey = this._sessionKey;

    try {
      await Promise.all(
        chunks.map(chunk => Courier.shared.client?.inbox.batchOpen(chunk))
      );
    } catch (error) {
      Courier.shared.client?.options.logger?.error(
        `[${CourierInboxDatastore.TAG}] Error batch opening messages:`, error
      );

      this.notifyError(error, sessionKey);
    }
  }

  /**
   * Unarchive a message.
   * @param message - The message to unarchive
   */
  public async unarchiveMessage({ message }: { message: InboxMessage }): Promise<void> {
    // Don't unarchive if already unarchived
    if (!message.archived) {
      return;
    }

    const beforeMessage = this._globalMessages.get(message.messageId);
    if (!beforeMessage) {
      return;
    }

    await this.executeWithRollback(async () => {
      // Mutate in global store
      const afterMessage = copyMessage(beforeMessage);
      afterMessage.archived = undefined;
      this._globalMessages.set(message.messageId, afterMessage);

      // Update all datasets
      this.updateDatasetsWithMessageChange(beforeMessage, afterMessage);

      // Apply the unarchive to the server
      await Courier.shared.client?.inbox.unarchive({ messageId: message.messageId });
    });
  }

  /**
   * Archive a message.
   * @param message - The message to archive
   */
  public async archiveMessage({ message }: { message: InboxMessage }): Promise<void> {
    // Don't archive if already archived
    if (message.archived) {
      return;
    }

    const beforeMessage = this._globalMessages.get(message.messageId);
    if (!beforeMessage) {
      return;
    }

    await this.executeWithRollback(async () => {
      // Mutate in global store
      const afterMessage = copyMessage(beforeMessage);
      afterMessage.archived = CourierInboxDatastore.getISONow();
      this._globalMessages.set(message.messageId, afterMessage);

      // Update all datasets
      this.updateDatasetsWithMessageChange(beforeMessage, afterMessage);

      // Apply the archive to the server
      await Courier.shared.client?.inbox.archive({ messageId: message.messageId });
    });
  }

  /**
   * Track a click event for a message.
   * @param message - The message that was clicked
   */
  public async clickMessage({ message }: { message: InboxMessage }): Promise<void> {
    // Clicking a message does not mutate it locally, but we still want error handling
    if (message.trackingIds?.clickTrackingId) {
      const sessionKey = this._sessionKey;

      try {
        await Courier.shared.client?.inbox.click({
          messageId: message.messageId,
          trackingId: message.trackingIds.clickTrackingId
        });
      } catch (error) {
        // Log error
        Courier.shared.client?.options.logger?.error(`[${CourierInboxDatastore.TAG}] Error clicking message:`, error);

        // Notify listeners of error
        this.notifyError(error, sessionKey);

        // Do NOT re-throw - swallow the error
      }
    }
  }

  /**
   * Track a click event for one of a message's actions.
   *
   * The tracking id travels on the action rather than the message, so an action click is
   * attributed to the button the reader actually pressed. A template that opts out of tracking
   * arrives without one, in which case there is nothing to report.
   *
   * @param messageId - The id of the message the action belongs to
   * @param action - The action that was clicked
   */
  public async clickMessageAction({ messageId, action }: { messageId: string, action: InboxAction }): Promise<void> {
    const trackingId = action.data?.['trackingId'];
    if (typeof trackingId !== 'string' || !trackingId) {
      return;
    }

    const sessionKey = this._sessionKey;

    try {
      await Courier.shared.client?.inbox.click({ messageId, trackingId });
    } catch (error) {
      Courier.shared.client?.options.logger?.error(`[${CourierInboxDatastore.TAG}] Error clicking message action:`, error);

      this.notifyError(error, sessionKey);

      // Do NOT re-throw - swallow the error
    }
  }

  /**
   * Archive all messages.
   *
   * Props:
   *  - datasetId: Optional: Only archive the messages in this dataset, loaded or not. If unset, every message is archived.
   *
   * @param props - Options to archive messages, see method documentation
   */
  public async archiveAllMessages(props?: { datasetId?: string }): Promise<void> {
    const filter = this.getBulkFilter(props?.datasetId);

    await this.executeWithRollback(async () => {
      this.updateAllMessages(InboxMessageEvent.ArchiveAll, filter);
      await Courier.shared.client?.inbox.archiveAll({ filter });
    });
  }

  /**
   * Mark all messages read.
   *
   * Props:
   *  - datasetId: Optional: Only mark the messages in this dataset, loaded or not. If unset, every message is marked read.
   *
   * @param props - Options to mark messages read, see method documentation
   */
  public async readAllMessages(props?: { datasetId?: string }): Promise<void> {
    const filter = this.getBulkFilter(props?.datasetId);

    await this.executeWithRollback(async () => {
      this.updateAllMessages(InboxMessageEvent.MarkAllRead, filter);
      await Courier.shared.client?.inbox.readAll({ filter });
    });
  }

  /**
   * Archive all read messages.
   *
   * Props:
   *  - datasetId: Optional: Only archive the read messages that match this dataset's filter, loaded or not.
   *    Its `status` doesn't count, so this also works for a dataset of unread messages.
   *    If unset, every read message is archived.
   *
   * @param props - Options to archive messages, see method documentation
   */
  public async archiveReadMessages(props?: { datasetId?: string }): Promise<void> {
    const datasetFilter = this.getBulkFilter(props?.datasetId);
    const filter = datasetFilter && { ...datasetFilter, status: undefined };

    await this.executeWithRollback(async () => {
      this.updateAllMessages(InboxMessageEvent.ArchiveRead, filter);
      await Courier.shared.client?.inbox.archiveRead({ filter });
    });
  }

  /** The filter that limits a bulk action to a dataset, or undefined for no limit. */
  private getBulkFilter(datasetId: string | undefined): CourierGetInboxMessagesQueryFilter | undefined {
    if (datasetId === undefined) {
      return undefined;
    }

    const dataset = this._datasets.get(datasetId);
    if (!dataset) {
      throw new Error(`[${CourierInboxDatastore.TAG}] Attempted to update all messages in dataset ${datasetId}, but the dataset does not exist.`);
    }
    return dataset.getFilter();
  }

  /**
   * Load datasets from the backend.
   *
   * Props:
   *  - canUseCache: If true and the dataset has already been loaded once, this will return the dataset from memory.
   *  - datasetIds: Optional: The set of dataset IDs to load. If unset, all known datasets will be loaded.
   *
   * @param props - Options to load datasets, see method documentation
   */
  public async load(props?: { canUseCache: boolean, datasetIds?: string[] }): Promise<void> {
    const client = Courier.shared.client;

    if (!client?.options.userId) {
      throw new Error('[Datastore] User is not signed in');
    }

    this.resetIfUserChanged();

    const canUseCache = props?.canUseCache ?? true;

    if (props?.datasetIds) {
      // flatMap asserts all members are defined
      const datasets: CourierInboxDataset[] = props.datasetIds.flatMap(id => {
        const dataset = this._datasets.get(id);
        return dataset ? [dataset] : [];
      });

      return await this.loadDatasets({ canUseCache, datasets });
    }

    return await this.loadDatasets({
      canUseCache,
      datasets: Array.from(this._datasets.values()),
    });
  }

  /**
   * Drop what was loaded for a previous user, so a load that fails can't leave their
   * messages in a dataset. Renewing the same user's token keeps everything.
   */
  private resetIfUserChanged(): void {
    const sessionKey = getSessionKey();
    const userChanged = this._sessionKey !== undefined && this._sessionKey !== sessionKey;
    this._sessionKey = sessionKey;

    if (userChanged) {
      this._catchUpId += 1;
      // Opens still waiting to be sent are the previous user's, and the client no longer is.
      this._pendingOpenMessageIds.clear();
      this._globalMessages.clear();
      for (const dataset of this._datasets.values()) {
        dataset.reset();
      }
    }
  }

  private async loadDatasets(props: { canUseCache: boolean, datasets: CourierInboxDataset[] }): Promise<void> {
    await Promise.all(props.datasets.map(async (dataset) => {
      await dataset.loadDataset(props.canUseCache);
      // Sync loaded messages to global store
      this.syncDatasetMessagesToGlobalStore(dataset);
    }));
  }

  /**
   * Sync messages from a dataset to the global message store.
   * This is called after datasets load messages to ensure the global store has all messages.
   */
  private syncDatasetMessagesToGlobalStore(dataset: CourierInboxDataset): void {
    const datasetState = dataset.toInboxDataset();
    for (const message of datasetState.messages) {
      // Only add if not already in global store (don't overwrite)
      if (!this._globalMessages.has(message.messageId)) {
        this._globalMessages.set(message.messageId, message);
      }
    }
  }

  /**
   * Fetch the next page of messages for the specified feed or datasetId.
   *
   * feedType is deprecated and will be removed in the next major release.
   * Please migrate to pass the same identifier as datasetId.
   * While both options are present, exactly one is required.
   *
   * @param props - Options to fetch the next page of messages, see method documetation
   */
  public async fetchNextPageOfMessages(props: { feedType?: string, datasetId?: string }): Promise<InboxDataSet | null> {
    const client = Courier.shared.client;

    if (!client?.options.userId) {
      throw new Error('User is not signed in');
    }

    let datasetIdToFetch: string;
    if (props.feedType && !props.datasetId) {
      Courier.shared.client?.options.logger.warn(`[${CourierInboxDatastore.TAG}] feedType is deprecated and` +
        `will be removed in the next major version. Please update callers to use datasetIds.`);
      datasetIdToFetch = props.feedType;
    } else if (props.datasetId) {
      datasetIdToFetch = props.datasetId;
    } else {
      throw new Error(`[${CourierInboxDatastore.TAG}] Exactly one of feedType or datasetId is required to call fetchNextPageOfMessages.`);
    }

    const datasetToFetch = this._datasets.get(datasetIdToFetch);
    if (!datasetToFetch) {
      throw new Error(`[${CourierInboxDatastore.TAG}] Attempted to fetch next page of messages for dataset ${datasetIdToFetch}, but the dataset does not exist.`);
    }

    return this.fetchNextPageForDataset({ dataset: datasetToFetch });
  }

  /**
   * Get the {@link InboxDataSet} representation of the dataset ID specified.
   * @param datasetId - The dataset ID to get
   */
  public getDatasetById(datasetId: string): InboxDataSet | undefined {
    return this._datasets.get(datasetId)?.toInboxDataset();
  }

  /**
   * Whether a dataset's messages have loaded for the signed-in user. Until then, an empty
   * dataset means "still loading" rather than "no messages".
   * @param datasetId - The dataset ID to check
   * @internal
   */
  public hasLoadedDataset(datasetId: string): boolean {
    return this._datasets.get(datasetId)?.hasLoaded ?? false;
  }

  /**
   * Get datasets currently in the datastore.
   * @returns A record mapping dataset IDs to their InboxDataSet representations
   */
  public getDatasets(): Record<string, InboxDataSet> {
    const datasets: Record<string, InboxDataSet> = {};
    for (const [id, dataset] of this._datasets.entries()) {
      datasets[id] = dataset.toInboxDataset();
    }
    return datasets;
  }

  /**
   * Get the number of unread messages across all datasets, not counting archived messages.
   *
   * A message in several datasets counts once. The one exception is a message that carries the
   * tags of two tabs, neither of which includes the other: until it loads, only the server knows
   * it's in both, so it counts in each.
   */
  public get totalUnreadCount(): number {
    const candidates = Array.from(this._datasets.values()).filter(dataset => dataset.holdsUnreadMessages);

    // Leave out a dataset whose messages are all in another one ("Mentions" beside "All").
    // Of two that include each other, the first stays.
    const datasets = candidates.filter((dataset, index) =>
      !candidates.some((other, otherIndex) =>
        otherIndex !== index &&
        other.includesUnreadOf(dataset) &&
        (otherIndex < index || !dataset.includesUnreadOf(other))));

    // The total can't be lower than any one tab's count. A tab that hasn't loaded, or failed to,
    // reads zero even when it includes others that have unread messages.
    const highestCount = Math.max(0, ...candidates.map(dataset => dataset.totalUnreadCount));
    if (datasets.length < 2) {
      return highestCount;
    }

    let total = datasets.reduce((sum, dataset) => sum + dataset.totalUnreadCount, 0);
    const seenIds = new Set<string>();
    for (const dataset of datasets) {
      for (const message of dataset.loadedMessages) {
        if (message.read || seenIds.has(message.messageId)) {
          continue;
        }
        seenIds.add(message.messageId);
        total += 1;
        for (const other of datasets) {
          if (other.messageQualifiesForDataset(message)) {
            total -= 1;
          }
        }
      }
    }

    return Math.max(total, highestCount);
  }

  private async fetchNextPageForDataset(props: { dataset: CourierInboxDataset }): Promise<InboxDataSet | null> {
    const result = await props.dataset.fetchNextPageOfMessages();
    if (result) {
      // Sync newly loaded messages to global store
      this.syncDatasetMessagesToGlobalStore(props.dataset);
    }
    return result;
  }

  private handleMessageEvent(envelope: InboxMessageEventEnvelope) {
    const event = envelope.event;

    if (event !== InboxMessageEvent.Opened) {
      this.noteChange();
    }

    // Handle new message
    if (event === InboxMessageEvent.NewMessage) {
      const message = envelope.data as InboxMessage;
      this._globalMessages.set(message.messageId, message);
      for (let dataset of this._datasets.values()) {
        dataset.addMessage(message);
      }
      return;
    }

    // Handle all-messages updates
    const isAllMessagesEvent = event === InboxMessageEvent.ArchiveAll ||
      event === InboxMessageEvent.ArchiveRead ||
      event === InboxMessageEvent.MarkAllRead;
    if (isAllMessagesEvent) {
      this.updateAllMessages(event, {}, envelope.accountId);
      return;
    }

    // Handle single-message update
    const messageId = envelope.messageId;
    if (messageId) {
      this.updateMessage(messageId, event);
      return;
    }

    Courier.shared.client?.options.logger?.warn(`[${CourierInboxDatastore.TAG}] Received unexpected event: ${event}`);
  }

  /**
   * Update all messages across all datasets for a bulk action, taken here or on another client.
   * This only handles InboxMessageEvents that do not specify a messageId.
   *
   * @param event - The bulk action
   * @param filter - Only update the messages this selects
   * @param accountId - Only update this tenant's messages
   *
   * Related: {@link CourierInboxDatastore.updateMessage}
   */
  private updateAllMessages(event: InboxMessageEvent, filter: CourierGetInboxMessagesQueryFilter = {}, accountId?: string) {
    const timestamp = CourierInboxDatastore.getISONow();

    // A client with a tenant only holds that tenant's messages, so there's nothing to tell apart.
    const checkTenant = !!accountId && accountId !== Courier.shared.client?.options.tenantId;

    // Selected from the datasets as well as the global store, so an event can
    // reconcile a rendered row whose global copy is already in the target state.
    // See collectMessagesForBulkUpdate.
    const applies = (message: InboxMessage): boolean => {
      if (checkTenant && message.accountId !== accountId || !filterSelects(filter, message)) {
        return false;
      }

      switch (event) {
        case InboxMessageEvent.MarkAllRead:
          return !message.read;
        case InboxMessageEvent.ArchiveAll:
          return !message.archived;
        case InboxMessageEvent.ArchiveRead:
          return !!message.read && !message.archived;
        default:
          return false;
      }
    };

    for (const beforeMessage of this.collectMessagesForBulkUpdate(applies)) {
      const afterMessage = copyMessage(beforeMessage);

      if (event === InboxMessageEvent.MarkAllRead) {
        afterMessage.read = timestamp;
      } else {
        afterMessage.archived = timestamp;
      }

      this._globalMessages.set(beforeMessage.messageId, afterMessage);
      this.updateDatasetsWithMessageChange(beforeMessage, afterMessage);
    }

    // Neither changes an unread message that a count includes.
    if (event === InboxMessageEvent.ArchiveRead || event === InboxMessageEvent.ArchiveAll && filter.archived) {
      return;
    }

    this.updateUnloadedUnread(event === InboxMessageEvent.ArchiveAll ? { ...filter, archived: false } : filter, checkTenant);
  }

  /**
   * Update the unread counts for changed messages that aren't loaded here. The ones that are loaded
   * have already been taken out, so what a dataset still counts is on pages that aren't.
   *
   * @param filter - Which messages changed
   * @param isOneTenant - Whether that's only true of one tenant's messages, of the several here
   */
  private updateUnloadedUnread(filter: CourierGetInboxMessagesQueryFilter, isOneTenant: boolean) {
    // For a dataset of read messages, the server counts those.
    const countsUnread = (dataset: CourierInboxDataset) => dataset.getFilter().status !== 'read';

    const datasets = Array.from(this._datasets.values()).filter(dataset =>
      filter.archived === undefined || filter.archived === dataset.getFilter().archived);
    const covered = isOneTenant ? [] : datasets.filter(dataset =>
      filterIncludes(filter, dataset.getFilter()) &&
      (!filter.status || (filter.status === 'unread') === countsUnread(dataset)));
    const unloadedCount = Math.max(0, ...covered.filter(countsUnread).map(dataset => dataset.totalUnreadCount));
    const unknownIds: string[] = [];

    for (const dataset of datasets) {
      if (covered.includes(dataset)) {
        dataset.setUnreadCount(0);
      } else if (!countsUnread(dataset) || filter.status === 'read') {
        continue;
      } else if (!isOneTenant && filterIncludes(dataset.getFilter(), filter)) {
        dataset.setUnreadCount(dataset.totalUnreadCount - unloadedCount);
      } else if (dataset.totalUnreadCount > 0) {
        unknownIds.push(dataset.toInboxDataset().id);
      }
    }

    // Only the server knows how many of the messages in these were changed.
    if (unknownIds.length > 0) {
      this.catchUp(this._catchUpId, isUnchanged => this.fetchUnreadCounts(unknownIds, isUnchanged)).catch(error => {
        Courier.shared.client?.options.logger?.error(`[${CourierInboxDatastore.TAG}] Error updating unread counts:`, error);
      });
    }
  }

  /**
   * Update a single message across all datasets from an InboxMessageEvent.
   * This only handles InboxMessageEvents that specify a messageId.
   *
   * Related: {@link CourierInboxDatastore.updateAllMessages}
   */
  private updateMessage(messageId: string, event: InboxMessageEvent) {
    // Get the message from global store
    const beforeMessage = this._globalMessages.get(messageId);
    if (!beforeMessage) {
      return;
    }

    let afterMessage: InboxMessage;

    switch (event) {
      case InboxMessageEvent.Archive:
        afterMessage = copyMessage(beforeMessage);
        afterMessage.archived = CourierInboxDatastore.getISONow();
        break;
      case InboxMessageEvent.Opened:
        afterMessage = copyMessage(beforeMessage);
        afterMessage.opened = CourierInboxDatastore.getISONow();
        break;
      case InboxMessageEvent.Read:
        afterMessage = copyMessage(beforeMessage);
        afterMessage.read = CourierInboxDatastore.getISONow();
        break;
      case InboxMessageEvent.Unarchive:
        afterMessage = copyMessage(beforeMessage);
        afterMessage.archived = undefined;
        break;
      case InboxMessageEvent.Unread:
        afterMessage = copyMessage(beforeMessage);
        afterMessage.read = undefined;
        break;
      case InboxMessageEvent.Clicked:
      case InboxMessageEvent.Unopened:
      default:
        return;
    }

    // Update global store and propagate to datasets
    this._globalMessages.set(messageId, afterMessage);
    this.updateDatasetsWithMessageChange(beforeMessage, afterMessage);
  }

  private clearDatasets() {
    this._catchUpId += 1;
    for (const dataset of this._datasets.values()) {
      dataset.retire();
    }
    this._datasets.clear();
    this._globalMessages.clear();
  }

  private static getISONow(): string {
    return new Date().toISOString();
  }

  /**
   * Create a snapshot of all datasets and global messages for rollback purposes.
   * This captures the current state of all messages and metadata.
   */
  private createDatastoreSnapshot(): DatastoreSnapshot {
    const snapshots: DatasetSnapshot[] = [];

    for (const [id, dataset] of this._datasets.entries()) {
      const datasetState = dataset.toInboxDataset();
      if (datasetState) {
        const copy = copyInboxDataSet(datasetState);
        if (copy) {
          snapshots.push({
            id,
            dataset: copy
          });
        }
      }
    }

    // Snapshot global messages
    const globalMessagesSnapshot = new Map<string, InboxMessage>();
    for (const [messageId, message] of this._globalMessages.entries()) {
      globalMessagesSnapshot.set(messageId, copyMessage(message));
    }

    return {
      datasets: snapshots,
      globalMessages: globalMessagesSnapshot
    };
  }

  /**
   * Restore all datasets and global messages from a snapshot, reverting any mutations.
   * This is used for rollback when API calls or updates to downstream datasets fail.
   */
  private restoreDatastoreSnapshot(snapshot: DatastoreSnapshot): void {
    // Restore global messages
    this._globalMessages.clear();
    for (const [messageId, message] of snapshot.globalMessages.entries()) {
      this._globalMessages.set(messageId, copyMessage(message));
    }

    // Restore datasets
    for (const datasetSnapshot of snapshot.datasets) {
      const dataset = this._datasets.get(datasetSnapshot.id);
      if (dataset) {
        dataset.restoreFromSnapshot(datasetSnapshot.dataset);
      }
    }
  }

  /**
   * Execute an operation with automatic rollback on failure.
   * Snapshots all datasets before the operation and restores them if the operation throws.
   *
   * Note: Errors are caught and logged, but not re-thrown to match the behavior
   * for backwards compatibility with the legacy (inbox/archive) datastore implementation.
   *
   * Note: This method exists at the datastore level (rather than dataset) to handle
   * errors from API calls.
   */
  private async executeWithRollback<T>(
    operation: () => Promise<T>
  ): Promise<T | void> {
    const snapshot = this.createDatastoreSnapshot();
    const sessionKey = this._sessionKey;
    this._pendingWrites += 1;
    this.noteChange();

    try {
      return await operation();
    } catch (error) {
      Courier.shared.client?.options.logger?.error(`[${CourierInboxDatastore.TAG}] Error during operation:`, error);

      // If another user's messages have started loading since, the snapshot isn't theirs.
      if (this._sessionKey === sessionKey) {
        this.restoreDatastoreSnapshot(snapshot);
      }

      this.notifyError(error, sessionKey);
    } finally {
      this._pendingWrites -= 1;
      this.noteChange();
    }
  }

  /**
   * Tell listeners that a request failed, unless another user's messages have started
   * loading since it was made. A listener shows the error in place of the list.
   */
  private notifyError(error: unknown, sessionKey: string | undefined): void {
    if (this._sessionKey !== sessionKey) return;

    this._listeners.forEach(listener => {
      listener.events.onError?.(error as Error);
    });
  }

  /**
   * Get the shared instance of CourierInboxDatastore.
   *
   * CourierInboxDatastore is a singleton. Instance methods should be accessed
   * through this `shared` static accessor.
   */
  public static get shared(): CourierInboxDatastore {
    if (!CourierInboxDatastore.instance) {
      CourierInboxDatastore.instance = new CourierInboxDatastore();
    }
    return CourierInboxDatastore.instance;
  }

}
