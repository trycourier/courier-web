import { existsSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import type { ExampleApp } from './playwright.config';

// Builds under test have no credentials, so this is also the signed-out check:
// every page has to render without errors and without calling Courier.

const COURIER_API_HOST = /^(api|inbox|realtime)(\.eu)?\.courier\.(com|io)$/;
const COURIER_ELEMENTS = 'courier-inbox, courier-inbox-popup-menu, courier-toast, courier-preferences';

test('every catalog page renders signed out', async ({ page }, info) => {
  const app = info.project.metadata as ExampleApp;
  const output = path.resolve(__dirname, '../..', app.output);
  expect(existsSync(output), `${app.output} exists (run ./scripts/check-examples.sh first)`).toBe(true);
  const problems = watch(page);

  const catalog = await page.goto(app.catalog);
  expect(catalog?.status(), `${app.catalog} status`).toBeLessThan(400);
  await settle(page);

  const linked = await page.$$eval('a[href^="/"]', links =>
    [...new Set(links.map(a => new URL((a as HTMLAnchorElement).href).pathname))],
  );
  const routes = [...new Set([...linked, ...app.extraRoutes])].filter(r => r !== app.catalog).sort();
  expect(linked.length, 'catalog links').toBeGreaterThan(0);
  expect.soft(problems.drain(), app.catalog).toEqual([]);

  // One test walks every route, so give each route its own time budget.
  test.setTimeout(30_000 + routes.length * 3_000);

  for (const route of routes) {
    await test.step(route, async () => {
      const response = await page.goto(route);
      expect.soft(response?.status(), `${route} status`).toBeLessThan(400);
      await settle(page);
      const rendered = await page.evaluate(
        selector => document.body.innerText.trim().length > 0 || !!document.querySelector(selector),
        COURIER_ELEMENTS,
      );
      expect.soft(rendered, `${route} renders something`).toBe(true);
      expect.soft(problems.drain(), route).toEqual([]);
    });
  }
});

/** Collects page errors, console errors and any call to the Courier API. */
function watch(page: Page) {
  let found: string[] = [];
  page.on('pageerror', error => found.push(`page error: ${error.message}`));
  page.on('console', message => {
    if (message.type() === 'error') found.push(`console error: ${message.text()}`);
  });
  page.on('request', request => {
    const host = new URL(request.url()).hostname;
    if (COURIER_API_HOST.test(host)) found.push(`signed-out request to ${host}`);
  });
  page.on('websocket', socket => {
    const host = new URL(socket.url()).hostname;
    if (COURIER_API_HOST.test(host)) found.push(`signed-out socket to ${host}`);
  });
  return {
    drain() {
      const out = found;
      found = [];
      return out;
    },
  };
}

/** Waits for the page to put something on screen, then for late async errors. */
async function settle(page: Page) {
  await page
    .waitForFunction(
      selector => document.body.innerText.trim().length > 0 || !!document.querySelector(selector),
      COURIER_ELEMENTS,
      { timeout: 10_000 },
    )
    .catch(() => {});
  await page.waitForTimeout(750);
}
