import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { API_KEY_SCRUB_SCRIPT, PRODUCTION_API_URLS, apiKeyStorageKey } from '../app/lib/api-key-scrub.js';

const PRODUCTION = { env: 'production', apiUrls: PRODUCTION_API_URLS };

/** A custom environment that uses production's URLs except for the ones named. */
function custom({ courierRest = '', courierGraphql = '', inboxGraphql = '', inboxWebSocket = '' } = {}) {
  return {
    env: 'custom',
    apiUrls: {
      courier: { rest: courierRest, graphql: courierGraphql },
      inbox: { graphql: inboxGraphql, webSocket: inboxWebSocket },
    },
  };
}

const DUMMY = 'pk_test_DUMMY_do_not_use_0123456789';

// Run the inline <head> script against a fake window, like a page load would.
function load(href, { storageBlocked = false } = {}) {
  const storage = new Map();
  const history = [];
  const window = {
    location: { href },
    sessionStorage: {
      setItem: (k, v) => {
        if (storageBlocked) throw new Error('blocked');
        storage.set(k, String(v));
      },
    },
    history: {
      state: null,
      replaceState: (_state, _title, url) => {
        history.push(url);
        window.location.href = new URL(url, href).href;
      },
    },
  };
  vm.runInNewContext(API_KEY_SCRUB_SCRIPT, { window, URL });
  return { href: window.location.href, history, storage };
}

test('a legacy ?apiKey= is moved to sessionStorage and removed from the URL', () => {
  const r = load(`https://www.courier.com/inbox-demo?tab=inbox&apiKey=${DUMMY}&userId=u1#x`);
  assert.deepEqual([...r.storage], [[apiKeyStorageKey(PRODUCTION), DUMMY]]);
  assert.ok(!r.href.includes(DUMMY), r.href);
  assert.ok(!r.history.join(' ').includes(DUMMY));
  assert.equal(r.href, 'https://www.courier.com/inbox-demo?tab=inbox&userId=u1&advanced=true#x');
});

test('works on the tests page and when the key is the only parameter', () => {
  const r = load(`https://www.courier.com/inbox-demo/tests?apiKey=${DUMMY}`);
  assert.equal(r.href, 'https://www.courier.com/inbox-demo/tests');
  assert.deepEqual([...r.storage], [[apiKeyStorageKey(PRODUCTION), DUMMY]]);
});

test('URLs without the parameter are left alone', () => {
  const r = load('https://www.courier.com/inbox-demo?tab=inbox');
  assert.equal(r.history.length, 0);
  assert.equal(r.storage.size, 0);
});

test('an empty ?apiKey= is removed without storing anything', () => {
  const r = load('https://www.courier.com/inbox-demo?apiKey=&tab=inbox');
  assert.equal(r.href, 'https://www.courier.com/inbox-demo?tab=inbox');
  assert.equal(r.storage.size, 0);
});

test('the key is stored with the environment the link was for', () => {
  const r = load(
    `https://www.courier.com/inbox-demo/tests?env=custom&courierRest=https%3A%2F%2Fapi.example.test&apiKey=${DUMMY}`,
  );
  assert.deepEqual([...r.storage], [[apiKeyStorageKey(custom({ courierRest: 'https://api.example.test' })), DUMMY]]);
  assert.equal(
    r.href,
    'https://www.courier.com/inbox-demo/tests?env=custom&courierRest=https%3A%2F%2Fapi.example.test',
  );
});

test('the key leaves the URL even when storage is blocked', () => {
  const r = load(`https://www.courier.com/inbox-demo?apiKey=${DUMMY}`, { storageBlocked: true });
  assert.equal(r.href, 'https://www.courier.com/inbox-demo');
  assert.equal(r.storage.size, 0);
});

test('a key from a demo page link turns on advanced mode, which is where the page applies it', () => {
  const open = (query) => new URL(load(`https://www.courier.com/inbox-demo?${query}`).href).searchParams;
  assert.equal(open(`apiKey=${DUMMY}`).get('advanced'), 'true');
  assert.deepEqual(open(`advanced=true&apiKey=${DUMMY}`).getAll('advanced'), ['true']);
  assert.equal(open('apiKey=').get('advanced'), null);
  assert.equal(open('tab=inbox').get('advanced'), null);
});

test('the head script and the app agree on where each environment keeps its key', () => {
  const rest = 'https://api.example.test';
  const urls = {
    courierRest: rest,
    courierGraphql: 'https://api.example.test/q',
    inboxGraphql: 'https://inbox.example.test/q',
    inboxWebSocket: 'wss://ws.example.test',
  };
  for (const [query, scope] of [
    ['', PRODUCTION],
    ['env=nonsense&', PRODUCTION],
    ['env=staging&', { ...PRODUCTION, env: 'staging' }],
    ['env=production-eu&', { ...PRODUCTION, env: 'production-eu' }],
    ['env=custom&', custom()],
    [`env=custom&courierRest=${encodeURIComponent(` ${rest} `)}&`, custom({ courierRest: rest })],
    [`env=custom&${new URLSearchParams(urls)}&`, custom(urls)],
  ]) {
    const r = load(`https://www.courier.com/inbox-demo?${query}apiKey=${DUMMY}`);
    assert.deepEqual([...r.storage], [[apiKeyStorageKey(scope), DUMMY]], query);
  }
});

test('each environment has its own entry, and so does each set of custom URLs', () => {
  const host = 'https://a.example.test';
  const entries = [
    ...['production', 'production-eu', 'staging', 'dev'].map((env) => apiKeyStorageKey({ ...PRODUCTION, env })),
    apiKeyStorageKey(custom()),
    // Changing any one URL is a different environment: tokens issued with the key would go there.
    ...['courierRest', 'courierGraphql', 'inboxGraphql', 'inboxWebSocket'].map((name) =>
      apiKeyStorageKey(custom({ [name]: host })),
    ),
  ];
  assert.equal(new Set(entries).size, entries.length);
});

test('spaces around a custom URL are ignored, and an empty one means production', () => {
  const inboxGraphql = 'https://a.example.test/q';
  assert.equal(apiKeyStorageKey(custom({ inboxGraphql: ` ${inboxGraphql} ` })), apiKeyStorageKey(custom({ inboxGraphql })));
  assert.equal(apiKeyStorageKey(custom()), apiKeyStorageKey({ env: 'custom', apiUrls: PRODUCTION_API_URLS }));
});

test('the layout runs the scrub before Google Tag Manager', () => {
  const layout = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8');
  const scrub = layout.indexOf('__html: API_KEY_SCRUB_SCRIPT');
  const gtm = layout.indexOf('googletagmanager.com');
  assert.ok(scrub !== -1 && gtm !== -1);
  assert.ok(scrub < gtm);
});
