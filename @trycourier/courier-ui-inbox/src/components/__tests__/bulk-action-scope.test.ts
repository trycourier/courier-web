import { CourierInbox } from "../courier-inbox";
import { CourierInboxDatastore } from "../../datastore/inbox-datastore";

/**
 * The header's menu is the same on every tab, so its actions have to say which one is open.
 */
describe("Header menu actions", () => {

  beforeAll(() => {
    // jsdom ships neither of these, and mounting the element relies on both.
    if (!globalThis.crypto?.getRandomValues) {
      Object.defineProperty(globalThis, "crypto", {
        writable: true,
        value: require("node:crypto").webcrypto,
      });
    }

    if (!window.matchMedia) {
      Object.defineProperty(window, "matchMedia", {
        writable: true,
        value: (query: string) => ({
          matches: false,
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        }),
      });
    }
  });

  // Nor this, which changing tabs relies on.
  beforeAll(() => {
    Element.prototype.scrollTo ??= () => {};
  });

  const actions = {
    make_all_read: "readAllMessages",
    archive_all: "archiveAllMessages",
    archive_read: "archiveReadMessages",
  } as const;

  function choose(inbox: CourierInbox, id: string) {
    const options = (inbox as any)._header.getActionOptions();
    options.find((option: { id: string }) => option.id === id).onClick();
  }

  it.each(Object.entries(actions))("%s covers the tab that's open", (id, method) => {
    const action = jest.spyOn(CourierInboxDatastore.shared, method).mockResolvedValue();
    const inbox = new CourierInbox();
    document.body.appendChild(inbox);
    inbox.setFeeds([
      { feedId: "inbox", title: "Inbox", tabs: [
        { datasetId: "all", title: "All", filter: {} },
        { datasetId: "mentions", title: "Mentions", filter: { tags: ["mention"] } },
      ] },
      { feedId: "archive", title: "Archive", tabs: [{ datasetId: "archived", title: "Archive", filter: { archived: true } }] },
    ]);

    choose(inbox, id);
    inbox.selectTab("mentions");
    choose(inbox, id);
    inbox.selectFeed("archive");
    choose(inbox, id);

    expect(action.mock.calls).toEqual([[{ datasetId: "all" }], [{ datasetId: "mentions" }], [{ datasetId: "archived" }]]);
    action.mockRestore();
  });

  it.each(Object.keys(actions))("%s does nothing if the datastore doesn't have the tab", async (id) => {
    const inbox = new CourierInbox();
    document.body.appendChild(inbox);
    CourierInboxDatastore.shared.registerFeeds([]);
    const rejections = jest.fn();
    process.on("unhandledRejection", rejections);

    choose(inbox, id);
    await new Promise(resolve => setTimeout(resolve));

    process.off("unhandledRejection", rejections);
    expect(rejections).not.toHaveBeenCalled();
  });

});
