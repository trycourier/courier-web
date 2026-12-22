import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { API_KEY_SCRUB_SCRIPT, API_KEY_STORAGE_KEY, parseStoredApiKey } from '../app/lib/api-key-scrub.js';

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
  return { href: window.location.href, history, storage, stored: parseStoredApiKey(storage.get(API_KEY_STORAGE_KEY)) };
}

test('a legacy ?apiKey= is moved to sessionStorage and removed from the URL', () => {
  const r = load(`https://www.courier.com/inbox-demo?tab=inbox&apiKey=${DUMMY}&userId=u1#x`);
  assert.deepEqual(r.stored, { key: DUMMY });
  assert.ok(!r.href.includes(DUMMY), r.href);
  assert.ok(!r.history.join(' ').includes(DUMMY));
  assert.equal(r.href, 'https://www.courier.com/inbox-demo?tab=inbox&userId=u1#x');
});

test('works on the tests page and when the key is the only parameter', () => {
  const r = load(`https://www.courier.com/inbox-demo/tests?apiKey=${DUMMY}`);
  assert.equal(r.href, 'https://www.courier.com/inbox-demo/tests');
  assert.deepEqual(r.stored, { key: DUMMY });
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
  assert.deepEqual(r.stored, { key: DUMMY, env: 'custom', courierRest: 'https://api.example.test' });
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

test('missing or malformed stored values are ignored', () => {
  for (const raw of [null, undefined, '', DUMMY, 'null', '{}', '{"key":""}', '{"key":1}']) {
    assert.equal(parseStoredApiKey(raw), undefined, String(raw));
  }
});

test('the layout runs the scrub before Google Tag Manager', () => {
  const layout = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8');
  const scrub = layout.indexOf('__html: API_KEY_SCRUB_SCRIPT');
  const gtm = layout.indexOf('googletagmanager.com');
  assert.ok(scrub !== -1 && gtm !== -1);
  assert.ok(scrub < gtm);
});
