// Shared by the server layout (inline <head> script) and the client store.
// Plain JS with no imports so tests/api-key-scrub.test.mjs can run it directly.

export const LEGACY_API_KEY_PARAM = 'apiKey';

const STORAGE_PREFIX = 'courier-designer:apiKey:';

/** The `?env=` values the app accepts. Anything else means production. */
export const API_ENVIRONMENT_IDS =
  /** @type {Array<'production' | 'production-eu' | 'staging' | 'dev' | 'custom'>} */ ([
    'production',
    'production-eu',
    'staging',
    'dev',
    'custom',
  ]);

/** The production URLs. A custom environment uses these for any URL it doesn't name. */
export const PRODUCTION_API_URLS = {
  courier: { rest: 'https://api.courier.com', graphql: 'https://api.courier.com/client/q' },
  inbox: { graphql: 'https://inbox.courier.com/q', webSocket: 'wss://realtime.courier.io' },
};

/**
 * The sessionStorage entry for one environment's API key. Each environment has its
 * own, so saving or clearing a key never touches another's. Custom environments are
 * told apart by all four URLs: tokens issued with the key go to each of those hosts, so a
 * link that changes just one of them must not pick the key up.
 *
 * @param {{ env: string, apiUrls: { courier: { rest: string, graphql: string }, inbox: { graphql: string, webSocket: string } } }} scope
 * @returns {string}
 */
export function apiKeyStorageKey({ env, apiUrls: { courier, inbox } }) {
  if (env !== 'custom') return STORAGE_PREFIX + env;
  const production = PRODUCTION_API_URLS;
  return `${STORAGE_PREFIX}custom:${JSON.stringify([
    courier.rest.trim() || production.courier.rest,
    courier.graphql.trim() || production.courier.graphql,
    inbox.graphql.trim() || production.inbox.graphql,
    inbox.webSocket.trim() || production.inbox.webSocket,
  ])}`;
}

/** The URL parameters that name a custom environment's hosts, in the order the entry lists them. */
const CUSTOM_URL_PARAMS = [
  ['courierRest', PRODUCTION_API_URLS.courier.rest],
  ['courierGraphql', PRODUCTION_API_URLS.courier.graphql],
  ['inboxGraphql', PRODUCTION_API_URLS.inbox.graphql],
  ['inboxWebSocket', PRODUCTION_API_URLS.inbox.webSocket],
];

/**
 * Runs inline in <head> before any other script, analytics included. Old links
 * may still carry ?apiKey=…: move it to sessionStorage, under the environment the
 * link was for (the entry apiKeyStorageKey names), and drop it from the URL (and
 * the current history entry) before anything can read location.href. If storage is
 * blocked the key is dropped all the same, and the page uses the server's key.
 *
 * The demo page only applies a saved key in advanced mode, so a link that brought one
 * there is switched to it. The key then works as it did, and can be seen and cleared.
 */
export const API_KEY_SCRUB_SCRIPT = `(function(){try{var u=new URL(window.location.href),p=u.searchParams,a=${JSON.stringify(
  LEGACY_API_KEY_PARAM,
)};if(!p.has(a))return;var k=(p.get(a)||'').trim(),e=p.get('env');p.delete(a);if(${JSON.stringify(
  API_ENVIRONMENT_IDS,
)}.indexOf(e)<0)e='production';if(e==='custom')e+=':'+JSON.stringify(${JSON.stringify(
  CUSTOM_URL_PARAMS,
)}.map(function(c){return(p.get(c[0])||'').trim()||c[1]}));try{if(k){window.sessionStorage.setItem(${JSON.stringify(
  STORAGE_PREFIX,
)}+e,k);if(!/\\/tests\\/?$/.test(u.pathname))p.set('advanced','true')}}catch(x){}window.history.replaceState(window.history.state,'',u.pathname+u.search+u.hash)}catch(x){}})();`;
