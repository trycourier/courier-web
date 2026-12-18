// Shared by the server layout (inline <head> script) and the client store.
// Plain JS with no imports so tests/api-key-scrub.test.mjs can run it directly.

export const API_KEY_STORAGE_KEY = 'courier-designer:apiKey';
export const LEGACY_API_KEY_PARAM = 'apiKey';

/**
 * Runs inline in <head> before any other script, analytics included. Old links
 * may still carry ?apiKey=…: move it to sessionStorage and drop it from the URL
 * (and the current history entry) before anything can read location.href.
 */
export const API_KEY_SCRUB_SCRIPT = `(function(){try{var u=new URL(window.location.href);if(!u.searchParams.has(${JSON.stringify(
  LEGACY_API_KEY_PARAM,
)}))return;var k=u.searchParams.get(${JSON.stringify(LEGACY_API_KEY_PARAM)});u.searchParams.delete(${JSON.stringify(
  LEGACY_API_KEY_PARAM,
)});try{if(k)window.sessionStorage.setItem(${JSON.stringify(API_KEY_STORAGE_KEY)},k)}catch(e){}window.history.replaceState(window.history.state,'',u.pathname+u.search+u.hash)}catch(e){}})();`;
