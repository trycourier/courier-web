// Shared by the server layout (inline <head> script) and the client store.
// Plain JS with no imports so tests/api-key-scrub.test.mjs can run it directly.

export const API_KEY_STORAGE_KEY = 'courier-designer:apiKey';
export const LEGACY_API_KEY_PARAM = 'apiKey';

/**
 * Runs inline in <head> before any other script, analytics included. Old links
 * may still carry ?apiKey=…: move it to sessionStorage, with the environment the
 * link was for, and drop it from the URL (and the current history entry) before
 * anything can read location.href. If storage is blocked the key is dropped all
 * the same, and the page uses the server's key.
 */
export const API_KEY_SCRUB_SCRIPT = `(function(){try{var u=new URL(window.location.href),p=u.searchParams;if(!p.has(${JSON.stringify(
  LEGACY_API_KEY_PARAM,
)}))return;var k=(p.get(${JSON.stringify(LEGACY_API_KEY_PARAM)})||'').trim();p.delete(${JSON.stringify(
  LEGACY_API_KEY_PARAM,
)});try{if(k)window.sessionStorage.setItem(${JSON.stringify(
  API_KEY_STORAGE_KEY,
)},JSON.stringify({key:k,env:p.get('env')||undefined,courierRest:p.get('courierRest')||undefined}))}catch(e){}window.history.replaceState(window.history.state,'',u.pathname+u.search+u.hash)}catch(e){}})();`;

/**
 * Reads a stored override, or undefined if the value is missing or malformed.
 *
 * @param {string | null | undefined} raw
 * @returns {{ key: string, env?: string, courierRest?: string } | undefined}
 */
export function parseStoredApiKey(raw) {
  if (!raw) return undefined;
  try {
    const value = JSON.parse(raw);
    return value && typeof value.key === 'string' && value.key ? value : undefined;
  } catch {
    return undefined;
  }
}
