import { AuthenticationListener, Courier, InboxMessage } from "@trycourier/courier-js";
import { CourierInboxList } from "./courier-inbox-list";
import { CourierInboxHeader } from "./courier-inbox-header";
import { CourierBaseElement, CourierComponentThemeMode, injectGlobalStyle, registerElement } from "@trycourier/courier-ui-core";
import { CourierInboxFeed, CourierInboxTab, InboxDataSet } from "../types/inbox-data-set";
import { CourierInboxDataStoreListener } from "../datastore/datastore-listener";
import { CourierInboxDatastore } from "../datastore/inbox-datastore";
import { getSessionKey } from "../utils/session-key";
import { CourierInboxHeaderFactoryProps, CourierInboxHeaderFeed, CourierInboxListItemActionFactoryProps, CourierInboxListItemFactoryProps, CourierInboxPaginationItemFactoryProps, CourierInboxStateEmptyFactoryProps, CourierInboxStateErrorFactoryProps, CourierInboxStateLoadingFactoryProps } from "../types/factories";
import { CourierInboxTheme, defaultLightTheme } from "../types/courier-inbox-theme";
import { CourierInboxThemeManager } from "../types/courier-inbox-theme-manager";
import { CourierInboxHeaderAction, CourierInboxListItemAction, defaultFeeds, defaultActions, defaultListItemActions } from "../types/inbox-defaults";

export class CourierInbox extends CourierBaseElement {

  static get id(): string {
    return 'courier-inbox';
  }

  /**
   * Returns the default set of feeds used by CourierInbox.
   * Exposed as a convenience for constructing matching datasets in
   * custom integrations (for example, when using CourierInboxDatastore directly).
   * 
   * @example
   * Returns:
   * [
   *   {
   *     feedId: 'inbox_feed',
   *     title: 'Inbox',
   *     iconSVG: CourierIconSVGs.inbox,
   *     tabs: [
   *       {
   *         datasetId: 'all_messages',
   *         title: 'All Messages',
   *         filter: {}
   *       }
   *     ]
   *   },
   *   {
   *     feedId: 'archive_feed',
   *     title: 'Archive',
   *     iconSVG: CourierIconSVGs.archive,
   *     tabs: [
   *       {
   *         datasetId: 'archived_messages',
   *         title: 'Archived Messages',
   *         filter: {
   *           archived: true
   *         }
   *       }
   *     ]
   *   }
   * ]
   */
  public static defaultFeeds(): CourierInboxFeed[] {
    return defaultFeeds();
  }

  /**
   * Returns the default header actions used by CourierInbox.
   * Exposed as a convenience for building matching headers in custom UIs.
   * 
   * @example
   * Returns:
   * [
   *   { id: 'readAll' },
   *   { id: 'archiveRead' },
   *   { id: 'archiveAll' }
   * ]
   */
  public static defaultActions(): CourierInboxHeaderAction[] {
    return defaultActions();
  }

  /**
   * Returns the default list item actions used by CourierInbox.
   * Exposed as a convenience for building matching message menus in custom UIs.
   * 
   * @example
   * Returns:
   * [
   *   { id: 'read_unread' },
   *   { id: 'archive_unarchive' }
   * ]
   */
  public static defaultListItemActions(): CourierInboxListItemAction[] {
    return defaultListItemActions();
  }

  // State
  private _currentFeedId: string = defaultFeeds()[0].feedId;
  private _feedTabMap: Map<string, string> = new Map();
  /** Counts tab loads, so a failure can tell whether a newer load has started since. */
  private _tabLoadId = 0;
  /** Whose messages this inbox last loaded. See getSessionKey. */
  private _sessionKey?: string;

  /** Returns the current feed type. */
  get currentFeedId(): string {
    return this._currentFeedId;
  }

  /** Returns the current tab ID for the current feed. */
  private get _currentTabId(): string {
    return this.getSelectedTabIdForFeed(this._currentFeedId);
  }

  /** Returns the selected tab ID for a given feed ID. */
  private getSelectedTabIdForFeed(feedId: string): string {
    return this._feedTabMap.get(feedId) ?? 'unknown_tab';
  }

  // Theming
  // Theme manager instance for handling theming logic
  private _themeManager: CourierInboxThemeManager;

  /** Returns the current theme object. */
  get theme() {
    return this._themeManager.getTheme();
  }

  /**
   * Set the light theme for the inbox.
   * @param theme The light theme object to set.
   */
  public setLightTheme(theme: CourierInboxTheme) {
    this._themeManager.setLightTheme(theme);
  }

  /**
   * Set the dark theme for the inbox.
   * @param theme The dark theme object to set.
   */
  public setDarkTheme(theme: CourierInboxTheme) {
    this._themeManager.setDarkTheme(theme);
  }

  /**
   * Set the theme mode (light/dark/system).
   * @param mode The theme mode to set.
   */
  public setMode(mode: CourierComponentThemeMode) {
    this._themeManager.setMode(mode);
  }


  // Components
  private _inboxStyle?: HTMLStyleElement;
  private _list?: CourierInboxList;
  private _datastoreListener: CourierInboxDataStoreListener | undefined;
  private _authListener: AuthenticationListener | undefined;
  private _feeds: CourierInboxFeed[] = defaultFeeds();
  /** When true, render injected preview messages and skip all network/realtime + the shared datastore. */
  private _isPreview = false;
  private _previewDataSet?: InboxDataSet;

  // Header
  private _header?: CourierInboxHeader;
  private _headerFactory: ((props: CourierInboxHeaderFactoryProps | undefined | null) => HTMLElement) | undefined | null = undefined;
  private _actions: CourierInboxHeaderAction[] = CourierInbox.defaultActions();

  // List
  private _onMessageClick?: (props: CourierInboxListItemFactoryProps) => void;
  private _onMessageActionClick?: (props: CourierInboxListItemActionFactoryProps) => void;
  private _onMessageLongPress?: (props: CourierInboxListItemFactoryProps) => void;
  private _listItemActions: CourierInboxListItemAction[] = CourierInbox.defaultListItemActions();

  // Default props
  private _defaultProps = {
    height: 'auto'
  };

  static get observedAttributes() {
    return ['height', 'light-theme', 'dark-theme', 'mode', 'feeds', 'message-click', 'message-action-click', 'message-long-press', 'preview'];
  }

  constructor(themeManager?: CourierInboxThemeManager) {
    super();
    this._themeManager = themeManager ?? new CourierInboxThemeManager(defaultLightTheme);
  }

  private resetInitialFeedAndTab() {
    if (!this._feeds.length) {
      throw new Error('No feeds are available to initialize.');
    }

    // Clear the feed tab map
    this._feedTabMap.clear();

    // Set the default (first) tab for each feed in the map
    for (const feed of this._feeds) {
      if (!feed.tabs || !feed.tabs.length) {
        throw new Error(`Feed "${feed.feedId}" does not contain any tabs. You must have at least one tab in each feed.`);
      }
      // Set the default (first) tab for each feed in the map
      this._feedTabMap.set(feed.feedId, feed.tabs[0].datasetId);
    }

    // Optionally set current feed and tab if not already set
    this._currentFeedId = this._feeds[0].feedId;
  }

  onComponentMounted() {
    this._isPreview = this.hasAttribute('preview') && this.getAttribute('preview') !== 'false';
    this.readInitialThemeAttributes();
    this.attachElements();
    this.setupThemeSubscription();
    this.setupAuthListener();
    this.initializeInboxData();
  }

  private readInitialThemeAttributes() {
    const lightTheme = this.getAttribute('light-theme');
    if (lightTheme) {
      try {
        this.setLightTheme(JSON.parse(lightTheme));
      } catch (error) {
        Courier.shared.client?.options.logger?.error('Failed to parse light-theme attribute:', error);
      }
    }

    const darkTheme = this.getAttribute('dark-theme');
    if (darkTheme) {
      try {
        this.setDarkTheme(JSON.parse(darkTheme));
      } catch (error) {
        Courier.shared.client?.options.logger?.error('Failed to parse dark-theme attribute:', error);
      }
    }

    const mode = this.getAttribute('mode');
    if (mode) {
      this._themeManager.setMode(mode as CourierComponentThemeMode);
    }
  }

  private setupThemeSubscription() {

    // Subscribe to theme changes
    this._themeManager.subscribe((_) => {
      this.refreshTheme();
    });

    // Refresh the theme
    this.refreshTheme();
  }

  private setupAuthListener() {
    this._authListener = Courier.shared.addAuthenticationListener(({ userId }) => {
      if (this._isPreview) return;
      if (userId) {
        this.refreshInBackground();
      }
    });
  }

  private initializeInboxData() {

    // Reset the initial feed and tab
    this.resetInitialFeedAndTab();

    // Preview mode: render injected data only. Do NOT touch the shared datastore
    // (its singleton is shared with the live inbox) or fetch from the network.
    if (this._isPreview) {
      this.renderPreview();
      return;
    }

    // Create the datasets from the feeds
    CourierInboxDatastore.shared.registerFeeds(this._feeds);

    // Create the data store listener. It leaves out onError, which reports a failed read,
    // archive or tracking request. The error state would take the reader's messages away.
    // A failed load rejects instead, and shows the error state where it's awaited.
    this._datastoreListener = new CourierInboxDataStoreListener({
      // A next-page fetch also emits onPageAdded, but this already carries the
      // full list with the new page included. Appending that page again would
      // render every message past the first page twice.
      onDataSetChange: (dataset: InboxDataSet) => {
        if (this._currentTabId === dataset.id) {
          // Loading for a new user empties the dataset first. Show the skeleton, not "No messages".
          // Undoing a failed Read All also reports a tab whose load failed, if a message has
          // arrived since. Its error stays up, because no load is running to end the skeleton.
          if (CourierInboxDatastore.shared.hasLoadedDataset(dataset.id)) {
            this._list?.setDataSet(dataset);
          } else if (!this._list?.isShowingError) {
            this._list?.setLoading(true);
          }
          this.updateHeader();
        }
      },
      onMessageAdd: (message: InboxMessage, index: number, datasetId: string) => {
        if (this._currentTabId === datasetId) {
          this._list?.addMessage(message, index);
          this.updateHeader();
        }
      },
      onMessageRemove: (_: InboxMessage, index: number, datasetId: string) => {
        if (this._currentTabId === datasetId) {
          this._list?.removeMessage(index);
          this.updateHeader();
        }
      },
      onMessageUpdate: (message: InboxMessage, index: number, datasetId: string) => {
        if (this._currentTabId === datasetId) {
          this._list?.updateMessage(message, index);
          this.updateHeader();
        }
      },
      onUnreadCountChange: (unreadCount: number, datasetId: string) => {
        // Always update the tab badges for all tabs
        this._header?.tabs?.updateTabUnreadCount(datasetId, unreadCount);

        // Only update the main unread count if it's the current tab
        if (this._currentTabId === datasetId) {
          this.updateHeader();
        }
      },
      onTotalUnreadCountChange: (_totalUnreadCount: number) => {
        // Re-render the header so custom headers that depend on total unread count can update
        this.updateHeader();
      }
    });

    // Add the data store listener to the datastore
    CourierInboxDatastore.shared.addDataStoreListener(this._datastoreListener);

    // Refresh the inbox
    this.refreshInBackground();
  }

  private attachElements() {

    // Inject style
    this._inboxStyle = injectGlobalStyle(CourierInbox.id, this.getStyles());

    // Header
    this._header = new CourierInboxHeader({
      themeManager: this._themeManager,
      actions: this._actions,
      onFeedChange: (feed: CourierInboxFeed) => {
        this.selectFeed(feed.feedId);
      },
      onFeedReselected: (feed: CourierInboxFeed) => {
        this.selectTab(feed.tabs[0].datasetId);
        this._list?.scrollToTop();
        this._header?.tabs?.scrollToStart();
      },
      onTabChange: (tab: CourierInboxTab) => {
        this.selectTab(tab.datasetId);
      },
      onTabReselected: (_tab: CourierInboxTab) => {
        this._list?.scrollToTop();
      }
    });

    // Build the element and set the initial feeds
    this._header?.build(undefined);
    this._header?.setFeeds(this._feeds);
    this._header?.setActionsDisabled(this._isPreview);
    this.appendChild(this._header);

    // Create list and ensure it's properly initialized
    this._list = new CourierInboxList({
      themeManager: this._themeManager,
      listItemActions: this._listItemActions,
      canClickListItems: false,
      canLongPressListItems: false,
      onRefresh: () => {
        this.refreshInBackground();
      },
      onPaginationTrigger: async (datasetId: string) => {
        try {
          await CourierInboxDatastore.shared.fetchNextPageOfMessages({
            datasetId: datasetId
          });
        } catch (error) {
          Courier.shared.client?.options.logger?.error('Failed to fetch next page of messages:', error);
        }
      },
      onMessageClick: (message, index) => {
        CourierInboxDatastore.shared.openMessage({ message });
        CourierInboxDatastore.shared.clickMessage({ message });

        this.dispatchEvent(new CustomEvent('message-click', {
          detail: { message, index },
          bubbles: true,
          composed: true
        }));

        this._onMessageClick?.({ message, index });
      },
      onMessageActionClick: (message, action, index) => {
        CourierInboxDatastore.shared.clickMessageAction({ messageId: message.messageId, action });

        this.dispatchEvent(new CustomEvent('message-action-click', {
          detail: { message, action, index },
          bubbles: true,
          composed: true
        }));

        this._onMessageActionClick?.({ message, action, index });
      },
      onMessageLongPress: (message, index) => {
        this.dispatchEvent(new CustomEvent('message-long-press', {
          detail: { message, index },
          bubbles: true,
          composed: true
        }));

        this._onMessageLongPress?.({ message, index });
      }
    });

    this.appendChild(this._list);

  }

  onComponentUnmounted() {
    this._themeManager.cleanup();
    this._datastoreListener?.remove();
    this._authListener?.remove();
    this._inboxStyle?.remove();
  }

  private refreshTheme() {
    this._list?.refreshInfoStateThemes();
    if (this._inboxStyle) {
      this._inboxStyle.textContent = this.getStyles();
    }
  }

  private getStyles(): string {
    return `
      ${CourierInbox.id} {
        display: flex;
        flex-direction: column;
        width: 100%;
        height: ${this._defaultProps.height};
      }

      ${CourierInbox.id} courier-inbox-list {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
      }
    `;
  }

  /**
   * Sets a custom header factory for the inbox.
   * @param factory - A function that returns an HTMLElement to render as the header.
   */
  public setHeader(factory: (props: CourierInboxHeaderFactoryProps | undefined | null) => HTMLElement) {
    this._headerFactory = factory;
    this.updateHeader();
  }

  /**
   * Removes the custom header factory from the inbox, reverting to the default header.
   */
  public removeHeader() {
    this._headerFactory = null;
    this.updateHeader();
  }

  /**
   * Sets a custom loading state factory for the inbox list.
   * @param factory - A function that returns an HTMLElement to render as the loading state.
   */
  public setLoadingState(factory: (props: CourierInboxStateLoadingFactoryProps | undefined | null) => HTMLElement) {
    this._list?.setLoadingStateFactory(factory);
  }

  /**
   * Sets a custom empty state factory for the inbox list.
   * @param factory - A function that returns an HTMLElement to render as the empty state.
   */
  public setEmptyState(factory: (props: CourierInboxStateEmptyFactoryProps | undefined | null) => HTMLElement) {
    this._list?.setEmptyStateFactory(factory);
  }

  /**
   * Sets a custom error state factory for the inbox list.
   * @param factory - A function that returns an HTMLElement to render as the error state.
   */
  public setErrorState(factory: (props: CourierInboxStateErrorFactoryProps | undefined | null) => HTMLElement) {
    this._list?.setErrorStateFactory(factory);
  }

  /**
   * Sets a custom list item factory for the inbox list.
   * @param factory - A function that returns an HTMLElement to render as a list item.
   */
  public setListItem(factory: (props: CourierInboxListItemFactoryProps | undefined | null) => HTMLElement) {
    this._list?.setListItemFactory(factory);
  }

  /**
   * Sets a custom pagination item factory for the inbox list.
   * @param factory - A function that returns an HTMLElement to render as a pagination item.
   */
  public setPaginationItem(factory: (props: CourierInboxPaginationItemFactoryProps | undefined | null) => HTMLElement) {
    this._list?.setPaginationItemFactory(factory);
  }

  /**
   * Registers a handler for message click events.
   * @param handler - A function to be called when a message is clicked.
   */
  public onMessageClick(handler?: (props: CourierInboxListItemFactoryProps) => void) {
    this._onMessageClick = handler;

    // Tell the list if we can click. This will update styles if needed.
    this._list?.setCanClickListItems(handler !== undefined);
  }

  /**
   * Registers a handler for message action click events.
   * @param handler - A function to be called when a message action is clicked.
   */
  public onMessageActionClick(handler?: (props: CourierInboxListItemActionFactoryProps) => void) {
    this._onMessageActionClick = handler;
  }

  /**
   * Registers a handler for message long press events.
   * @param handler - A function to be called when a message is long-pressed.
   */
  public onMessageLongPress(handler?: (props: CourierInboxListItemFactoryProps) => void) {
    this._onMessageLongPress = handler;

    // Tell the list if we can long press. This will update styles if needed.
    this._list?.setCanLongPressListItems(handler !== undefined);
  }

  private async reloadListForTab() {
    this._list?.selectDataset(this._currentTabId);

    // Preview mode: re-render injected data for the selected tab; never hit the datastore.
    if (this._isPreview) {
      this.renderPreview();
      return;
    }

    // Nothing to load before sign-in. Signing in loads every tab, this one included.
    if (!Courier.shared.client?.options.userId) {
      return;
    }

    // Load data for the tab
    await CourierInboxDatastore.shared.load({
      canUseCache: true,
      datasetIds: [this._currentTabId]
    });
  }

  /**
   * Sets the active feed for the inbox.
   * @param feedId - The feed ID to display.
   */
  public selectFeed(feedId: string) {
    const feed = this._feeds.find(f => f.feedId === feedId);
    if (!feed) {
      throw new Error(`Feed "${feedId}" does not exist.`);
    }

    // If reselecting the current feed, reset to first tab and reload
    if (this._currentFeedId === feedId) {
      if (!feed.tabs || feed.tabs.length === 0) {
        throw new Error(`Feed "${feedId}" does not contain any tabs. You must have at least one tab in each feed.`);
      }
      const firstTabId = feed.tabs[0].datasetId;
      this._header?.selectFeed(feedId, firstTabId);
      this.selectTab(firstTabId);
      return;
    }

    // Set the current feed and update the header
    this._currentFeedId = feedId;
    this._header?.selectFeed(feedId, this._currentTabId);
    this.selectTab(this._currentTabId);
  }

  /**
   * Switches to a tab by updating components and loading data.
   * @param tabId - The tab ID to switch to.
   * @param animate - Whether to animate the scroll to top.
   */
  public selectTab(tabId: string) {
    const currentFeed = this._feeds.find(feed => feed.feedId === this._currentFeedId);
    if (!currentFeed) {
      throw new Error(`Feed "${this._currentFeedId}" does not exist.`);
    }

    const tabExistsInCurrentFeed = currentFeed.tabs?.some(tab => tab.datasetId === tabId);
    if (!tabExistsInCurrentFeed) {
      throw new Error(`Tab "${tabId}" does not exist in feed "${currentFeed.feedId}".`);
    }

    // Save the selected tab for the current feed
    this._feedTabMap.set(this._currentFeedId, tabId);

    // Update components
    this._header?.tabs?.setSelectedTab(tabId);
    const loadId = ++this._tabLoadId;
    this.reloadListForTab().catch((err) => {
      // Loading the tab can fail (e.g. network). Show the list's error state instead
      // of leaving the skeleton up, unless the user has moved on to another tab, a newer
      // load (switching away and back) has replaced this one, or an overlapping reload
      // has already put this tab's messages on screen.
      Courier.shared.client?.options.logger?.error?.('Inbox failed to load tab', err);
      if (loadId === this._tabLoadId && this._currentTabId === tabId && !this._list?.isShowingMessages) {
        this._list?.setError(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  /**
   * Updates unread counts for a list of tabs.
   * @param tabs - The tabs to update unread counts for.
   */
  private updateTabUnreadCounts(tabs: CourierInboxTab[]) {
    for (const tab of tabs) {
      const dataset = CourierInboxDatastore.shared.getDatasetById(tab.datasetId);
      if (dataset) {
        this._header?.tabs?.updateTabUnreadCount(tab.datasetId, dataset.unreadCount);
      }
    }
  }

  /**
   * Sets the enabled header actions for the inbox.
   * Pass an empty array to remove all actions.
   * @param actions - The header actions to enable (e.g., [{ id: 'readAll', iconSVG: '...', text: '...' }]).
   */
  public setActions(actions: CourierInboxHeaderAction[]) {
    this._actions = actions;
    this._header?.setActions(this._actions);
  }

  /**
   * Sets the enabled list item actions for the inbox.
   * Pass an empty array to remove all actions.
   * @param actions - The list item actions to enable (e.g., [{ id: 'read_unread', readIconSVG: '...', unreadIconSVG: '...' }]).
   */
  public setListItemActions(actions: CourierInboxListItemAction[]) {
    this._listItemActions = actions;
    this._list?.setListItemActions(this._listItemActions);
  }

  /**
   * Sets the feeds for the inbox.
   * @param feeds - The feeds to set for the inbox.
   */
  public setFeeds(feeds: CourierInboxFeed[]) {
    this._feeds = feeds;

    // Reset the initial feed and tab
    this.resetInitialFeedAndTab();

    // Create datasets from the feeds (skip in preview — never touch the shared datastore)
    if (!this._isPreview) {
      CourierInboxDatastore.shared.registerFeeds(this._feeds);
    }

    // Update the header with new feeds
    this._header?.setFeeds(this._feeds);

    // Select the correct feed and tab before updating header to avoid tabs flashing
    this._header?.selectFeed(this._currentFeedId, this._currentTabId);

    // Update header (now with correct feed/tab selected)
    this.updateHeader();

    // Reload the list for the current tab
    this._list?.selectDataset(this._currentTabId);
    this._list?.scrollToTop(false);

    // Preview mode renders injected data; otherwise fetch.
    if (this._isPreview) {
      this.renderPreview();
    } else {
      this.refreshInBackground();
    }
  }

  /** Get the current set of feeds. */
  public getFeeds() {
    return this._feeds;
  }

  /**
   * Returns the header feeds in the format expected by header factories.
   * @public
   */
  public getHeaderFeeds(): CourierInboxHeaderFeed[] {
    return this._feeds.map(feed => ({
      feedId: feed.feedId,
      title: feed.title,
      iconSVG: feed.iconSVG,
      tabs: feed.tabs.map(tab => ({
        datasetId: tab.datasetId,
        title: tab.title,
        // Preview mode is detached from the datastore, so its injected count is
        // the only unread count there is — without this a custom header in
        // preview always reads zero.
        unreadCount: this._isPreview
          ? (tab.datasetId === this._currentTabId ? this._previewDataSet?.unreadCount ?? 0 : 0)
          : CourierInboxDatastore.shared.getDatasetById(tab.datasetId)?.unreadCount ?? 0,
        isSelected: tab.datasetId === this._currentTabId,
        filter: tab.filter
      })),
      isSelected: feed.feedId === this._currentFeedId
    }));
  }

  private updateHeader() {
    const tabId = this._currentTabId;
    if (!tabId) {
      return;
    }
    const props: CourierInboxHeaderFactoryProps = {
      feeds: this.getHeaderFeeds()
    };

    switch (this._headerFactory) {
      case undefined:
        // Render default header
        this._header?.render(props);
        break;
      case null:
        // Remove header
        this._header?.build(null);
        break;
      default:
        // Render custom header
        const headerElement = this._headerFactory(props);
        this._header?.build(headerElement);
        break;
    }

  }

  private async afterLoad() {

    // The host switched to preview data while this was loading. Leave its badges alone.
    if (this._isPreview) return;

    // Update all tab unread counts immediately after loading data
    for (const feed of this._feeds) {
      this.updateTabUnreadCounts(feed.tabs);
    }

    // Connect to socket for realtime updates (don't wait for this)
    await CourierInboxDatastore.shared.listenForUpdates();
  }

  /** Whether the inbox fetches at all: not in preview mode, and only once a user is signed in. */
  private canFetch(): boolean {

    // Preview mode renders injected data only — never fetch.
    if (this._isPreview) return false;

    // Nothing to load until a user is signed in
    if (!Courier.shared.client?.options.userId) {
      Courier.shared.client?.options.logger.error('No user signed in. Please call Courier.shared.signIn(...) to load the inbox.')
      return false;
    }

    return true;
  }

  /**
   * Forces a reload of the inbox data, bypassing the cache.
   */
  public async refresh() {
    if (!this.canFetch()) return;

    await Promise.all(this.reloadDatasets());
    await this.afterLoad();
  }

  /**
   * Like refresh(), for callers that don't await it. A failure is logged, and the tabs
   * that loaded still get their badges and realtime updates.
   */
  private refreshInBackground() {
    if (!this.canFetch()) return;

    const loads = this.reloadDatasets().map(load => load.catch((err) => {
      Courier.shared.client?.options.logger?.error?.('Inbox failed to refresh', err);
    }));

    Promise.all(loads).then(() => this.afterLoad()).catch((err) => {
      Courier.shared.client?.options.logger?.error?.('Inbox failed to refresh', err);
    });
  }

  /**
   * Starts reloading every dataset in the shared datastore, including any the host registered
   * besides this inbox's tabs. Each loads on its own, so a failure (e.g. network) belongs to
   * its tab: the list shows it only if that tab is on screen, no newer load has started
   * since, and there are no messages to keep (say, after the host renewed the user's token).
   */
  private reloadDatasets(): Promise<void>[] {
    const loadId = ++this._tabLoadId;

    // An error left from the previous user isn't this one's.
    const sessionKey = getSessionKey();
    if (this._sessionKey !== sessionKey && this._list?.isShowingError) {
      this._list.setLoading(true);
    }
    this._sessionKey = sessionKey;

    return Object.keys(CourierInboxDatastore.shared.getDatasets()).map(async (tabId) => {
      try {
        await CourierInboxDatastore.shared.load({ canUseCache: false, datasetIds: [tabId] });
      } catch (err) {
        if (loadId === this._tabLoadId && this._currentTabId === tabId && !this._list?.isShowingMessages) {
          this._list?.setError(err instanceof Error ? err : new Error(String(err)));
        }
        throw err;
      }
    });
  }

  /**
   * Render injected "dummy" inbox messages and skip all network/realtime + the
   * shared datastore (so a live inbox elsewhere is unaffected). Pass `null` to
   * clear preview mode.
   */
  public setPreviewData(messages: InboxMessage[] | null, options?: { unreadCount?: number }): void {
    this._isPreview = Boolean(messages);
    this._header?.setActionsDisabled(this._isPreview);

    if (!messages) {
      this._previewDataSet = undefined;
      return;
    }

    // The preview replaces any live load still running, so its failure isn't shown.
    ++this._tabLoadId;

    // Detach from the shared datastore so live updates can't overwrite the preview.
    if (this._datastoreListener) {
      CourierInboxDatastore.shared.removeDataStoreListener(this._datastoreListener);
      this._datastoreListener = undefined;
    }

    const unreadCount = options?.unreadCount ?? messages.filter(m => !m.read).length;
    this._previewDataSet = {
      id: this._currentTabId,
      messages,
      unreadCount,
      canPaginate: false,
      paginationCursor: null
    };
    this.renderPreview();
  }

  /** Render the current preview dataset into the list + header (preview mode only). */
  private renderPreview(): void {
    if (!this._previewDataSet) return;
    const dataSet: InboxDataSet = { ...this._previewDataSet, id: this._currentTabId };
    this._list?.setDataSet(dataSet);
    this._header?.tabs?.updateTabUnreadCount(this._currentTabId, dataSet.unreadCount);
    this.updateHeader();
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string) {
    if (oldValue === newValue) return;
    switch (name) {
      case 'height':
        const height = newValue || this._defaultProps.height;
        this.style.height = height;
        break;
      case 'message-click':
        if (newValue) {
          try {
            this._onMessageClick = new Function('props', newValue) as (props: CourierInboxListItemFactoryProps) => void;
          } catch (error) {
            Courier.shared.client?.options.logger?.error('Failed to parse message-click handler:', error);
          }
        } else {
          this._onMessageClick = undefined;
        }
        break;
      case 'message-action-click':
        if (newValue) {
          try {
            this._onMessageActionClick = new Function('props', newValue) as (props: CourierInboxListItemActionFactoryProps) => void;
          } catch (error) {
            Courier.shared.client?.options.logger?.error('Failed to parse message-action-click handler:', error);
          }
        } else {
          this._onMessageActionClick = undefined;
        }
        break;
      case 'message-long-press':
        if (newValue) {
          try {
            this._onMessageLongPress = new Function('props', newValue) as (props: CourierInboxListItemFactoryProps) => void;
          } catch (error) {
            Courier.shared.client?.options.logger?.error('Failed to parse message-long-press handler:', error);
          }
        } else {
          this._onMessageLongPress = undefined;
        }
        break;
      case 'feeds':
        if (newValue) {
          try {
            const feeds = JSON.parse(newValue);
            if (this._datastoreListener) {
              this.setFeeds(feeds);
            } else {
              this._feeds = feeds;
            }
          } catch (error) {
            Courier.shared.client?.options.logger?.error('Failed to parse feeds attribute:', error);
          }
        }
        break;
      case 'light-theme':
        if (newValue) {
          this.setLightTheme(JSON.parse(newValue));
        }
        break;
      case 'dark-theme':
        if (newValue) {
          this.setDarkTheme(JSON.parse(newValue));
        }
        break;
      case 'mode':
        this._themeManager.setMode(newValue as CourierComponentThemeMode);
        break;
      case 'preview':
        this._isPreview = newValue != null && newValue !== 'false';
        this._header?.setActionsDisabled(this._isPreview);
        break;
    }
  }

}

registerElement(CourierInbox);
