import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { API_KEY_SCRUB_SCRIPT, API_KEY_STORAGE_KEY } from '../app/lib/api-key-scrub.js';

const DUMMY = 'pk_test_DUMMY_do_not_use_0123456789';

// Run the inline <head> script against a fake window, like a page load would.
function load(href) {
  const storage = new Map();
  const history = [];
  const window = {
    location: { href },
    sessionStorage: { setItem: (k, v) => storage.set(k, String(v)) },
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
  assert.equal(r.storage.get(API_KEY_STORAGE_KEY), DUMMY);
  assert.ok(!r.href.includes(DUMMY), r.href);
  assert.ok(!r.history.join(' ').includes(DUMMY));
  assert.equal(r.href, 'https://www.courier.com/inbox-demo?tab=inbox&userId=u1#x');
});

test('works on the tests page and when the key is the only parameter', () => {
  const r = load(`https://www.courier.com/inbox-demo/tests?apiKey=${DUMMY}`);
  assert.equal(r.href, 'https://www.courier.com/inbox-demo/tests');
  assert.equal(r.storage.get(API_KEY_STORAGE_KEY), DUMMY);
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
