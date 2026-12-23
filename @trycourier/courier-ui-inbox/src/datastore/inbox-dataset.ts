import { Courier, InboxMessage } from "@trycourier/courier-js";
import { copyMessage, mutableInboxMessageFieldsEqual } from "../utils/utils";
import { CourierInboxDatasetFilter, InboxDataSet } from "../types/inbox-data-set";
import { CourierGetInboxMessagesQueryFilter } from "@trycourier/courier-js";
import { CourierInboxDataStoreListener } from "./datastore-listener";
import { CourierInboxDatastore } from "./inbox-datastore";

export class CourierInboxDataset {
  /** The unique ID for this dataset, provided by the consumer to later identify this set of messages. */
  private _id: string;

  /** The set of messages in this dataset. */
  private _messages: InboxMessage[] = [];

  /**
   * True if the first fetch of messages has completed successfully.
   *
   * This marker is used to distinguish if _messages can be returned when cached messages
   * are acceptable, since an empty array of messages could indicate they weren't
   * ever fetched or that they were fetched but there are currently none in the dataset.
   */
  private _firstFetchComplete: boolean = false;

  /** True if the fetched dataset sets hasNextPage to true. */
  private _hasNextPage: boolean = false;

  /**
   * The pagination cursor to pass to subsequent fetch requests
   * or null if this is the first request or a response has indicated
   * there is no next page.
   */
  private _lastPaginationCursor?: string;

  /**
   * The next-page fetch in flight, if any. The pagination trigger can fire again before
   * a fetch returns, and a second fetch would request the same cursor and append the
   * same page twice, so overlapping calls share this one.
   */
  private _nextPageFetch?: Promise<InboxDataSet | null>;

  /** Settles when the {@link refresh} that's running does, whether or not it worked. */
  private _refresh?: Promise<void>;

  /**
   * Incremented each time the first page is fetched. A next-page fetch that started
   * before a reload continues the old list, so its page is dropped rather than appended.
   */
  private _loadGeneration: number = 0;

  /**
   * The load whose response this dataset holds. Responses can arrive out of order, and one
   * from an older load is dropped.
   */
  private _appliedGeneration: number = 0;

  private readonly _filter: CourierInboxDatasetFilter;
  private readonly _datastoreListeners: CourierInboxDataStoreListener[] = [];

  /**
   * The total unread count loaded before messages are fetched.
   * Used to show unread badge counts on tabs before the user clicks into them.
   *
   * Total unread count is maintained manually (rather than derived from _messages) because:
   *
   * 1. We load unread counts for all tabs in view before their messages are loaded.
   * 2. The set of loaded messages may not fully reflect the unread count for a tab.
   *    Messages are paginated, so unread messages may be present on the server but
   *    but not on the client.
   */
  private _totalUnreadCount: number = 0;

  public constructor(
    id: string,
    filter: CourierInboxDatasetFilter,
  ) {
    this._id = id;

    // Make a copy of the input filters so this dataset's filters are immutable.
    this._filter = {
      tags: filter.tags ? [...(filter.tags)] : undefined,
      archived: filter.archived || false,
      status: filter.status,
      from: filter.from
    };
  }

  /** Get the current total unread count. */
  get totalUnreadCount(): number {
    return this._totalUnreadCount;
  }

  /** Private setter for unread count. */
  private set totalUnreadCount(count: number) {
    this._totalUnreadCount = count > 0 ? count : 0;
  }

  /**
   * Set the unread count explicitly.
   * Used for batch loading unread counts for all datasets before messages are fetched.
   */
  public setUnreadCount(count: number): void {
    this.totalUnreadCount = count;
    this._datastoreListeners.forEach(listener => {
      listener.events.onUnreadCountChange?.(count, this._id);
      listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
    });
  }

  /**
   * Get the filter configuration for this dataset.
   * Used for batch loading unread counts.
   */
  public getFilter(): CourierGetInboxMessagesQueryFilter {
    return {
      tags: this._filter.tags,
      archived: this._filter.archived,
      status: this._filter.status,
      from: this._filter.from,
    };
  }

  /**
   * Add a message to the dataset if it qualifies based on the dataset's filters.
   *
   * @param message the message to add
   * @returns true if the message was added, false if it doesn't qualify or is already here
   */
  addMessage(message: InboxMessage, insertIndex: number = 0): boolean {
    // A fetch can return a message just before its realtime event arrives.
    if (this.indexOfMessage(message) > -1) {
      return false;
    }

    const messageCopy = copyMessage(message);
    if (this.messageQualifiesForDataset(messageCopy)) {
      this._messages.splice(insertIndex, 0, messageCopy);

      if (!messageCopy.read) {
        this.totalUnreadCount += 1;
      }

      this._datastoreListeners.forEach(listener => {
        listener.events.onMessageAdd?.(messageCopy, insertIndex, this._id);
        listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
        listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
      });

      return true;
    }

    return false;
  }

  /**
   * Update the messages and unread count for the dataset based on a change in a message.
   *
   * Based on a message's change (unread -> read, archived -> unarchived, etc) this method
   * inserts, updates, removes, or excludes it from the dataset. Given the before/existing
   * and after states, it updates the unread count.
   *
   * The before state identifies messages that would qualify for the dataset
   * before the dataset (or a particular message in the dataset) has been loaded.
   * These messages may not be explicitly removed from the dataset since they aren't
   * yet present, but may have an effect on the unread count.
   *
   * @param beforeMessage the message before the change
   * @param afterMessage the message after the change
   * @returns true if afterMessage qualifies for the dataset and was inserted or updated, false if the message was removed
   */
  updateWithMessageChange(beforeMessage: InboxMessage, afterMessage: InboxMessage): boolean {
    const index = this.indexOfMessage(afterMessage);
    const existingMessage = this._messages[index];
    const newMessage = copyMessage(afterMessage);

    // The message was already inserted or updated
    // Exit early to prevent double-counting changes to the unread count
    if (existingMessage && mutableInboxMessageFieldsEqual(existingMessage, newMessage)) {
      return true;
    }

    // Message is already in dataset but hasn't been updated yet
    if (existingMessage) {

      // Message still qualifies for dataset after mutation
      // Update it in place and modify unread count based on the state change
      if (this.messageQualifiesForDataset(newMessage)) {
        const unreadChange = this.calculateUnreadChange(existingMessage, newMessage);

        this._messages.splice(index, 1, newMessage);
        this.totalUnreadCount += unreadChange;

        this._datastoreListeners.forEach(listener => {
          listener.events.onMessageUpdate?.(newMessage, index, this._id);
          listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
          listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
        });

        return true;
      }

      // Message no longer qualifies for dataset
      // Remove it, which may also update unread count
      this.removeMessage(existingMessage);
      return false;
    }

    // Message is not yet in the dataset
    // Check if the after-mutation message qualifies for this dataset
    if (this.messageQualifiesForDataset(afterMessage)) {

      // Add the message to the dataset
      // We re-implement the addMessage logic here since the unreadCount change logic differs
      // from the public method
      const insertIndex = this.findInsertIndex(afterMessage);
      this._messages.splice(insertIndex, 0, copyMessage(afterMessage));

      // Calculate unread count change based on the transition
      const beforeQualifies = this.messageQualifiesForDataset(beforeMessage);
      const unreadChange = beforeQualifies
        // If beforeMessage qualified but wasn't present, this is a state change and could either
        // increment or decrement the unread count
        ? this.calculateUnreadChange(beforeMessage, afterMessage)

        // If beforeMessage didn't qualify, this is a new message to this dataset
        // Update unread count based on afterMessage's read state
        : (!afterMessage.read ? 1 : 0);

      this.totalUnreadCount += unreadChange;

      this._datastoreListeners.forEach(listener => {
        listener.events.onMessageAdd?.(afterMessage, insertIndex, this._id);
        listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
        listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
      });

      return true;
    }

    // At this point the message was neither updated, removed, nor added.
    // We know afterMessage does NOT qualify for this dataset (checked above).
    // We must still determine if the mutation affects the unread count for this dataset.
    //
    // Consider the scenario where the unread count for this dataset has been loaded, but its messages have not.
    // In another dataset, a message which affects the unread count here is mutated (marked read, archived, etc).
    // We should update the unread count, even though the message hasn't been loaded here yet.

    const beforeQualifies = this.messageQualifiesForDataset(beforeMessage);
    if (beforeQualifies) {

      // beforeMessage qualified for this dataset but afterMessage does not.
      // If beforeMessage was unread, it contributed to the count and should be decremented.
      if (!beforeMessage.read) {
        this.totalUnreadCount -= 1;
      }

      this._datastoreListeners.forEach(listener => {
        listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
        listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
      });
    }

    return false;
  }

  private calculateUnreadChange(beforeMessage: InboxMessage, afterMessage: InboxMessage): number {
    // Message transitioned from read to unread
    if (beforeMessage.read && !afterMessage.read) {
      return 1;
    }

    // Message transitioned from unread to read
    if (!beforeMessage.read && afterMessage.read) {
      return -1;
    }

    // Message did not change read states
    return 0;
  }

  /**
   * Remove the specified message from this dataset, if it's present.
   *
   * @param message the message to remove from this dataset
   * @returns true if the message was removed, else false
   */
  removeMessage(message: InboxMessage): boolean {
    const indexToRemove = this.indexOfMessage(message);
    if (indexToRemove > -1) {
      this._messages.splice(indexToRemove, 1);

      if (!message.read) {
        this.totalUnreadCount -= 1;
      }

      this._datastoreListeners.forEach(listener => {
        listener.events.onMessageRemove?.(message, indexToRemove, this._id);
        listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
        listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
      });

      return true;
    }

    return false;
  }

  getMessage(messageId: string): InboxMessage | undefined {
    return this._messages.find(message => message.messageId === messageId);
  }

  /**
   * Forget everything loaded, because the signed-in user changed. Responses still on their
   * way belong to the previous user and are dropped when they arrive.
   */
  reset(): void {
    this._appliedGeneration = ++this._loadGeneration;
    this._nextPageFetch = undefined;
    this._messages = [];
    this.totalUnreadCount = 0;
    this._hasNextPage = false;
    this._lastPaginationCursor = undefined;
    this._firstFetchComplete = false;

    this._datastoreListeners.forEach(listener => {
      listener.events.onDataSetChange?.(this.toInboxDataset());
      listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
      listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
    });
  }

  /**
   * Take this dataset out of use, because another has replaced it. A response still on its way
   * is dropped, and nothing more is reported to the listeners, which now follow the new one.
   */
  retire(): void {
    this._datastoreListeners.length = 0;
    this.reset();
  }

  /** False until the first page has loaded, and again after a reset. */
  get hasLoaded(): boolean {
    return this._firstFetchComplete;
  }

  async loadDataset(canUseCache: boolean): Promise<void> {
    // Returned cached data if it's requested and available
    if (canUseCache && this._firstFetchComplete) {
      this._datastoreListeners.forEach(listener => {
        listener.events.onDataSetChange?.(this.toInboxDataset());
        listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
        listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
      });
      return;
    }

    const generation = ++this._loadGeneration;
    this._nextPageFetch = undefined;

    const fetchedDataset = await this.fetchMessages();

    // A newer load has landed since, or the user has changed (see reset).
    if (generation <= this._appliedGeneration) {
      return;
    }
    this._appliedGeneration = generation;

    // Unpack response and call listeners
    this._messages = [...fetchedDataset.messages];
    this.totalUnreadCount = fetchedDataset.unreadCount;
    this._hasNextPage = fetchedDataset.canPaginate;
    this._lastPaginationCursor = fetchedDataset.paginationCursor ?? undefined;
    this._firstFetchComplete = true;

    this._datastoreListeners.forEach(listener => {
      listener.events.onDataSetChange?.(this.toInboxDataset());
      listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
      listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
    });
  }

  /**
   * Refetch the first page without losing the reader's place, to catch up after the realtime
   * connection was down. {@link loadDataset} starts the list over instead.
   *
   * @returns the first page as it's now shown, or nothing if a newer load replaced this one
   */
  refresh(): Promise<InboxMessage[]> {
    const refresh = this.refetchFirstPage();
    const settled = refresh.then(() => { }, () => { });
    this._refresh = settled;
    void settled.then(() => {
      if (this._refresh === settled) {
        this._refresh = undefined;
      }
    });
    return refresh;
  }

  private async refetchFirstPage(): Promise<InboxMessage[]> {
    const generation = ++this._loadGeneration;
    this._nextPageFetch = undefined;
    const before = new Map(this._messages.map(message => [message.messageId, message]));

    const fetchedDataset = await this.fetchMessages();

    // As in loadDataset: a newer load has landed since, or the user has changed.
    if (generation <= this._appliedGeneration) {
      return [];
    }
    this._appliedGeneration = generation;

    const current = new Map(this._messages.map(message => [message.messageId, message]));
    const fetchedIds = new Set(fetchedDataset.messages.map(message => message.messageId));
    let unreadCount = fetchedDataset.unreadCount;

    // The reader can read or archive a message while the fetch is running, and the response may
    // be from before that. A changed message is always a new object, so what they did wins.
    const firstPage = fetchedDataset.messages.flatMap(fetched => {
      const messageBefore = before.get(fetched.messageId);
      const messageNow = current.get(fetched.messageId);
      if (!messageBefore || messageBefore === messageNow) {
        return [fetched];
      }
      if (!messageNow) {
        unreadCount -= fetched.read ? 0 : 1;
        return [];
      }
      unreadCount += this.calculateUnreadChange(fetched, messageNow);
      return [messageNow];
    });

    // Pages loaded beyond the first are still good if they continue the page just fetched.
    // With no overlap there may be a gap between the two, so the list starts over.
    const lastFetchedIndex = this._messages.reduce(
      (last, { messageId }, index) => fetchedIds.has(messageId) ? index : last, -1);
    const olderMessages = fetchedDataset.canPaginate && lastFetchedIndex > -1
      ? this._messages.slice(lastFetchedIndex + 1)
      : [];

    // Messages that arrived in realtime during the fetch can be too new for its response.
    const arrivedDuringFetch = this._messages.filter(({ messageId }) =>
      !before.has(messageId) && !fetchedIds.has(messageId));
    unreadCount += arrivedDuringFetch.filter(message => !message.read).length;

    this._messages = [
      ...arrivedDuringFetch.filter(message => !olderMessages.includes(message)),
      ...firstPage,
      ...olderMessages,
    ];
    this.totalUnreadCount = unreadCount;
    if (olderMessages.length === 0) {
      this._hasNextPage = fetchedDataset.canPaginate;
      this._lastPaginationCursor = fetchedDataset.paginationCursor ?? undefined;
    }

    this._datastoreListeners.forEach(listener => {
      listener.events.onDataSetChange?.(this.toInboxDataset());
      listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
      listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
    });

    return firstPage;
  }

  async fetchNextPageOfMessages(): Promise<InboxDataSet | null> {
    // A refresh decides where the next page starts, so wait for one that's running.
    if (this._refresh) {
      await this._refresh;
    }

    if (this._nextPageFetch) {
      return this._nextPageFetch;
    }

    if (!this._hasNextPage) {
      return null;
    }

    const pageFetch = this.fetchAndAppendNextPage(this._loadGeneration);
    this._nextPageFetch = pageFetch;
    try {
      return await pageFetch;
    } finally {
      // A reload clears it, and a fetch started after that reload then holds it instead.
      if (this._nextPageFetch === pageFetch) {
        this._nextPageFetch = undefined;
      }
    }
  }

  private async fetchAndAppendNextPage(generation: number): Promise<InboxDataSet | null> {
    const fetchedDataset = await this.fetchMessages(this._lastPaginationCursor);

    if (generation !== this._loadGeneration) {
      return null;
    }

    // Unpack response and call listeners
    this._messages = [...this._messages, ...fetchedDataset.messages];
    this._hasNextPage = fetchedDataset.canPaginate;
    this._lastPaginationCursor = fetchedDataset.paginationCursor ?? undefined;
    this._firstFetchComplete = true;

    this._datastoreListeners.forEach(listener => {
      listener.events.onDataSetChange?.(this.toInboxDataset());
      listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
      listener.events.onPageAdded?.(fetchedDataset);
      listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
    });

    return fetchedDataset;
  }

  addDatastoreListener(listener: CourierInboxDataStoreListener): void {
    this._datastoreListeners.push(listener);
  }

  removeDatastoreListener(listener: CourierInboxDataStoreListener): void {
    const index = this._datastoreListeners.indexOf(listener);

    if (index > -1) {
      this._datastoreListeners.splice(index, 1);
    }
  }

  toInboxDataset(): InboxDataSet {
    return {
      id: this._id,
      messages: [...this._messages],
      unreadCount: this.totalUnreadCount,
      canPaginate: this._hasNextPage,
      paginationCursor: this._lastPaginationCursor ?? null
    };
  }

  private async fetchMessages(startCursor?: string): Promise<InboxDataSet> {
    const client = Courier.shared.client;

    if (!client?.options.userId) {
      throw new Error('User is not signed in');
    }

    const response = await client.inbox.getMessages({
      paginationLimit: Courier.shared.paginationLimit,
      startCursor,
      filter: this.getFilter(),
    });

    return {
      id: this._id,
      messages: [...(response.data?.messages?.nodes ?? [])],
      unreadCount: response.data?.unreadCount ?? 0,
      canPaginate: response.data?.messages?.pageInfo?.hasNextPage ?? false,
      paginationCursor: response.data?.messages?.pageInfo?.startCursor ?? null,
    }
  }

  private indexOfMessage(message: InboxMessage): number {
    return this._messages.findIndex(m => m.messageId === message.messageId);
  }

  /**
   * Find the insert index for a new message in a data set
   * @param newMessage - The new message to insert
   * @param dataSet - The data set to insert the message into
   * @returns The index to insert the message at
   */
  private findInsertIndex(newMessage: InboxMessage): number {
    const messages = this._messages;

    for (let i = 0; i < messages.length; i++) {
      const message = messages[i];
      if (message.created && newMessage.created && message.created < newMessage.created) {
        return i;
      }
    }

    return messages.length;
  }

  private messageQualifiesForDataset(message: InboxMessage): boolean {
    // Is the message archived state compatible with the dataset?
    if (message.archived && !this._filter.archived ||
      !message.archived && this._filter.archived) {
      return false;
    }

    // Is the message read state compatible with the dataset?
    if (message.read && this._filter.status === 'unread' ||
      !message.read && this._filter.status === 'read') {
      return false;
    }

    // Is the message recent enough for the dataset's lower time bound?
    // Mirrors the server-side `from` filter so real-time and optimistic
    // messages created before `from` don't leak into the dataset locally.
    if (this._filter.from && message.created &&
      new Date(message.created).getTime() < new Date(this._filter.from).getTime()) {
      return false;
    }

    // At this point, the message and dataset have compatible
    // read and archived states.

    // If the dataset requires tags, does the message have tags?
    if (this._filter.tags && !message.tags) {
      return false;
    }

    // Does one of the message's tags match this dataset's tags?
    if (this._filter.tags && message.tags) {
      for (const tag of this._filter.tags) {
        if (message.tags.includes(tag)) {
          return true;
        }
      }
      return false;
    }

    // Either:
    //  - dataset and message have no tags
    //  - dataset doesn't require tags and
    //    the dataset and message have compatible read and archived states
    return true;
  }

  /**
   * Restore this dataset from a snapshot.
   *
   * Note: _firstFetchComplete does not need to be restored
   * as it indicates specific lifecycle stages for the dataset.
   */
  public restoreFromSnapshot(snapshot: InboxDataSet): void {
    this._messages = snapshot.messages.map(m => copyMessage(m));

    this.totalUnreadCount = snapshot.unreadCount;
    this._hasNextPage = snapshot.canPaginate;
    this._lastPaginationCursor = snapshot.paginationCursor ?? undefined;

    this._datastoreListeners.forEach(listener => {
      listener.events.onDataSetChange?.(snapshot);
      listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
      listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
    });
  }
}
