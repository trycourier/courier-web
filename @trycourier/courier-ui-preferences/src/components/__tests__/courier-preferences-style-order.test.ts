// The root only references the child elements via `as` casts, so TS elides
// those imports and their `registerElement` side-effects never run on their own.
import "../courier-preferences-section";
import "../courier-preferences-topic";
import "../courier-channel-routing";
import "../courier-digest-schedule";
import "../courier-preference-toggle";

import { Courier, CourierPreferencePage } from "@trycourier/courier-js";
import { CourierPreferences } from "../courier-preferences";
import { stylesheetValue } from "./stylesheet-value";

/**
 * Host CSS that overrides the components' classes at the same specificity wins
 * by coming later in the document. A host can add its stylesheet after the
 * element mounts (a lazy-loaded route, CSS-in-JS), so the element's `<style>`
 * tags have to stay where they started, even when a load swaps the sections
 * for the loading skeleton and brings them back after an await.
 */

const HOST_COLOR = "rgb(1, 2, 3)";

function page(topicName = "Promotions"): CourierPreferencePage {
  return {
    showCourierFooter: false,
    heading: "",
    description: "",
    sections: [
      {
        sectionId: "s1",
        name: "Marketing",
        hasCustomRouting: false,
        routingOptions: ["email"],
        topics: [{ templateId: "t1", templateName: topicName, defaultStatus: "OPTED_IN" }],
      },
    ],
    recipientPreferences: [],
  } as unknown as CourierPreferencePage;
}

/** Host CSS with the same specificity as the section and topic rules. */
function addHostOverride(): void {
  const style = document.createElement("style");
  style.setAttribute("data-host-override", "");
  style.textContent = `
    courier-preferences-section .courier-pref-section-title { color: ${HOST_COLOR}; }
    courier-preferences-topic .courier-pref-topic-name { color: ${HOST_COLOR}; }
  `;
  document.head.appendChild(style);
}

function expectHostWins(el: CourierPreferences): void {
  const sectionTitle = el.querySelector(".courier-pref-section-title");
  const topicName = el.querySelector(".courier-pref-topic-name");
  expect(sectionTitle).not.toBeNull();
  expect(topicName).not.toBeNull();
  expect(stylesheetValue(sectionTitle!, "color")).toBe(HOST_COLOR);
  expect(stylesheetValue(topicName!, "color")).toBe(HOST_COLOR);
}

/** Resolves in a later task, like a network response. */
function later<T>(value: T): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(value), 0));
}

afterEach(() => {
  Courier.shared.signOut();
  jest.restoreAllMocks();
  while (document.body.firstChild) {
    document.body.firstChild.remove();
  }
  document.head.querySelectorAll("style[data-host-override]").forEach(s => s.remove());
});

describe("courier-preferences style order", () => {
  it("keeps host CSS added after mount winning once the first load finishes", async () => {
    Courier.shared.signIn({ userId: "user-1", jwt: "test-jwt" });
    let resolveLoad!: (page: CourierPreferencePage) => void;
    jest
      .spyOn(Courier.shared.client!.preferences, "getPreferencePage")
      .mockReturnValue(new Promise(resolve => { resolveLoad = resolve; }));

    const el = new CourierPreferences();
    document.body.appendChild(el);
    addHostOverride();

    resolveLoad(page());
    await later(undefined);

    expectHostWins(el);
  });

  it("keeps host CSS winning across a reload that shows the loading skeleton", async () => {
    const el = new CourierPreferences();
    document.body.appendChild(el);
    el.setPreviewData(page());
    addHostOverride();
    expectHostWins(el);

    // A host shows the loading state while it fetches the data it will inject.
    el.setLoading(true);
    expect(el.querySelector("courier-preferences-section")).toBeNull();
    const next = await later(page("Product updates"));
    el.setPreviewData(next);
    el.setLoading(false);

    expectHostWins(el);
  });
});
