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

/** What a custom environment uses when it doesn't name a REST URL. */
export const DEFAULT_COURIER_REST = 'https://api.courier.com';

/**
 * The sessionStorage entry for one environment's API key. Each environment has its
 * own, so saving or clearing a key never touches another's. Custom environments are
 * told apart by REST URL.
 *
 * @param {{ env: string, courierRest: string }} scope
 * @returns {string}
 */
export function apiKeyStorageKey({ env, courierRest }) {
  return STORAGE_PREFIX + (env === 'custom' ? `custom:${courierRest.trim() || DEFAULT_COURIER_REST}` : env);
}

/**
 * Runs inline in <head> before any other script, analytics included. Old links
 * may still carry ?apiKey=…: move it to sessionStorage, under the environment the
 * link was for (the entry apiKeyStorageKey names), and drop it from the URL (and
 * the current history entry) before anything can read location.href. If storage is
 * blocked the key is dropped all the same, and the page uses the server's key.
 */
export const API_KEY_SCRUB_SCRIPT = `(function(){try{var u=new URL(window.location.href),p=u.searchParams,a=${JSON.stringify(
  LEGACY_API_KEY_PARAM,
)};if(!p.has(a))return;var k=(p.get(a)||'').trim(),e=p.get('env');p.delete(a);if(${JSON.stringify(
  API_ENVIRONMENT_IDS,
)}.indexOf(e)<0)e='production';if(e==='custom')e+=':'+((p.get('courierRest')||'').trim()||${JSON.stringify(
  DEFAULT_COURIER_REST,
)});try{if(k)window.sessionStorage.setItem(${JSON.stringify(
  STORAGE_PREFIX,
)}+e,k)}catch(x){}window.history.replaceState(window.history.state,'',u.pathname+u.search+u.hash)}catch(x){}})();`;
