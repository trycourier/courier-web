'use client';

import { useSyncExternalStore } from 'react';
import { API_KEY_STORAGE_KEY } from './api-key-scrub';

/**
 * The optional API key override lives in sessionStorage, never in the URL.
 *
 * A key in the query string ends up in browser history, in shared links, and in
 * the page URL that analytics (Google Tag Manager, loaded in app/layout.tsx)
 * records. sessionStorage is per tab and is cleared when the tab closes.
 * Legacy ?apiKey= links are moved here by API_KEY_SCRUB_SCRIPT (app/layout.tsx).
 */
const CHANGE_EVENT = 'courier-designer:apiKey-change';

export function readSessionApiKey(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.sessionStorage.getItem(API_KEY_STORAGE_KEY) || undefined;
  } catch {
    return undefined;
  }
}

export function writeSessionApiKey(value: string | undefined): void {
  if (typeof window === 'undefined') return;
  const key = value?.trim();
  try {
    if (key) window.sessionStorage.setItem(API_KEY_STORAGE_KEY, key);
    else window.sessionStorage.removeItem(API_KEY_STORAGE_KEY);
  } catch {
    // Storage blocked: the override simply lasts until the next reload.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** The current override, or undefined to use the server's default key. */
export function useSessionApiKey(): string | undefined {
  return useSyncExternalStore(subscribe, readSessionApiKey, () => undefined);
}
