import { Courier, InboxMessage } from "@trycourier/courier-js";
import { copyMessage, mutableInboxMessageFieldsEqual } from "../utils/utils";
import { CourierInboxDatasetFilter, InboxDataSet } from "../types/inbox-data-set";
import { CourierGetInboxMessagesQueryFilter } from "@trycourier/courier-js";
import { CourierInboxDataStoreListener } from "./datastore-listener";
import { CourierInboxDatastore } from "./inbox-datastore";

function messageIds(messages: InboxMessage[]): Set<string> {
  return new Set(messages.map(message => message.messageId));
}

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
   * The messages that were here when some may have been missed, until a {@link refresh} catches
   * up. Realtime messages that arrive after that say nothing about what's between the two.
   */
  private _idsBeforeGap?: Set<string>;

  /** Incremented each time the first page is fetched. */
  private _loadGeneration: number = 0;

  /**
   * The load whose response this dataset holds. Responses can arrive out of order, and one
   * from an older load is dropped. So is a next page that was requested for an earlier list.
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
    this._idsBeforeGap = undefined;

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

    const fetchedDataset = await this.fetchMessages();

    // A newer load has landed since, or the user has changed (see reset).
    if (generation <= this._appliedGeneration) {
      return;
    }
    this._appliedGeneration = generation;
    this._nextPageFetch = undefined;

    // Unpack response and call listeners
    this._messages = [...fetchedDataset.messages];
    if (this._idsBeforeGap) {
      // This may have been fetched before the gap, so a refresh still has to close it.
      this._idsBeforeGap = messageIds(this._messages);
    }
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

  /** Note that messages may have been missed, so the ones here may not lead up to the next. */
  markGap(): void {
    this._idsBeforeGap ??= messageIds(this._messages);
  }

  /**
   * Refetch the first page without losing the reader's place, to catch up after the realtime
   * connection was down. {@link loadDataset} starts the list over instead.
   *
   * @param canApply checked when the response arrives. If it's false, the response is dropped.
   * @returns the first page, and the messages that should have been on it but weren't, or
   *          undefined if the response was dropped or a newer load replaced it
   */
  refresh(canApply: () => boolean): Promise<{ firstPage: InboxMessage[], removed: InboxMessage[] } | undefined> {
    const refresh = this.refetchFirstPage(canApply);
    const settled = refresh.then(() => { }, () => { });
    this._refresh = settled;
    void settled.then(() => {
      if (this._refresh === settled) {
        this._refresh = undefined;
      }
    });
    return refresh;
  }

  private async refetchFirstPage(canApply: () => boolean) {
    const generation = ++this._loadGeneration;

    const { messages: fetchedMessages, unreadCount, canPaginate, paginationCursor } = await this.fetchMessages();

    // As in loadDataset: a newer load has landed since, or the user has changed.
    if (generation <= this._appliedGeneration || !canApply()) {
      return undefined;
    }
    this._appliedGeneration = generation;
    this._nextPageFetch = undefined;

    const previousMessages = this._messages;
    const fetchedIds = messageIds(fetchedMessages);

    // Opening a message doesn't hold up a refresh, so the response can be from before it.
    const openedAt = new Map(previousMessages.map(({ messageId, opened }) => [messageId, opened]));
    const firstPage = fetchedMessages.map(message => {
      const opened = message.opened ?? openedAt.get(message.messageId);
      return opened === message.opened ? message : { ...message, opened };
    });

    // Pages loaded beyond the first are still good if they continue the page just fetched.
    // With no overlap there may be a gap between the two, so the list starts over.
    const idsBeforeGap = this._idsBeforeGap ?? messageIds(previousMessages);
    const lastFetchedIndex = previousMessages.reduce(
      (last, { messageId }, index) => fetchedIds.has(messageId) && idsBeforeGap.has(messageId) ? index : last, -1);
    const olderMessages = canPaginate && lastFetchedIndex > -1
      ? previousMessages.slice(lastFetchedIndex + 1).filter(({ messageId }) => !fetchedIds.has(messageId))
      : [];

    this._messages = [...firstPage, ...olderMessages];
    this._idsBeforeGap = undefined;
    this.totalUnreadCount = unreadCount;
    if (olderMessages.length === 0) {
      this._hasNextPage = canPaginate;
      this._lastPaginationCursor = paginationCursor ?? undefined;
    }

    this._datastoreListeners.forEach(listener => {
      listener.events.onDataSetChange?.(this.toInboxDataset());
      listener.events.onUnreadCountChange?.(this.totalUnreadCount, this._id);
      listener.events.onTotalUnreadCountChange?.(CourierInboxDatastore.shared.totalUnreadCount);
    });

    // A message older than the page may just be on a later one.
    const oldestFetched = fetchedMessages[fetchedMessages.length - 1]?.created;
    const currentIds = messageIds(this._messages);
    const removed = previousMessages.filter(({ messageId, created }) =>
      !currentIds.has(messageId) &&
      (!canPaginate || (!!created && !!oldestFetched && created > oldestFetched)));

    return { firstPage, removed };
  }

  async fetchNextPageOfMessages(): Promise<InboxDataSet | null> {
    // A refresh decides where the next page starts, so wait for one that's running.
    while (this._refresh) {
      await this._refresh;
    }

    if (this._nextPageFetch) {
      return this._nextPageFetch;
    }

    if (!this._hasNextPage) {
      return null;
    }

    const pageFetch = this.fetchAndAppendNextPage(this._appliedGeneration);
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

    // The list this page continues has been replaced.
    if (generation !== this._appliedGeneration) {
      return null;
    }

    // Unpack response and call listeners
    // A message on this page can be listed already, if it changed before the page was loaded.
    const fetchedIds = messageIds(fetchedDataset.messages);
    const listed = new Map(this._messages.map(message => [message.messageId, message]));
    this._messages = [
      ...this._messages.filter(({ messageId }) => !fetchedIds.has(messageId)),
      ...fetchedDataset.messages.map(message => listed.get(message.messageId) ?? message),
    ];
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

    // GraphQL reports a failed query with a 200 and no data. That isn't an empty inbox.
    if (!response.data?.messages) {
      throw new Error('The server returned no messages data');
    }

    const { messages, unreadCount } = response.data;
    return {
      id: this._id,
      messages: [...(messages.nodes ?? [])],
      unreadCount: unreadCount ?? 0,
      canPaginate: messages.pageInfo?.hasNextPage ?? false,
      paginationCursor: messages.pageInfo?.startCursor ?? null,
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

  /** The messages loaded so far, without the copy {@link toInboxDataset} makes. */
  get loadedMessages(): readonly InboxMessage[] {
    return this._messages;
  }

  /** Whether this dataset can contain unread messages that aren't archived. */
  get holdsUnreadMessages(): boolean {
    return !this._filter.archived && this._filter.status !== 'read';
  }

  /** Whether every unread message in another dataset is in this one too, going by their filters. */
  includesUnreadOf(other: CourierInboxDataset): boolean {
    const { tags, from } = this._filter;
    const { tags: otherTags, from: otherFrom } = other._filter;

    const includesTags = !tags || !!otherTags?.every(tag => tags.includes(tag));
    const includesDates = !from || (!!otherFrom && new Date(otherFrom).getTime() >= new Date(from).getTime());
    return includesTags && includesDates;
  }

  messageQualifiesForDataset(message: InboxMessage): boolean {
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
