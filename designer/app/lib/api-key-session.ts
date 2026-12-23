'use client';

import { useSyncExternalStore } from 'react';
import { apiKeyStorageKey } from './api-key-scrub';
import { type CourierApiUrls } from '@trycourier/courier-react';
import { type ApiEnvironment } from './api-urls';

/**
 * The optional API key override lives in sessionStorage, never in the URL.
 *
 * A key in the query string ends up in browser history, in shared links, and in
 * the page URL that analytics (Google Tag Manager, loaded in app/layout.tsx)
 * records. sessionStorage is per tab and is cleared when the tab closes.
 * Legacy ?apiKey= links are moved here by API_KEY_SCRUB_SCRIPT (app/layout.tsx).
 *
 * Each environment has its own entry (see apiKeyStorageKey), and a key only
 * applies to the environment it was saved for.
 */
const CHANGE_EVENT = 'courier-designer:apiKey-change';

/** The environment a key belongs to. Custom environments are told apart by their URLs. */
export interface ApiKeyScope {
  env: ApiEnvironment;
  apiUrls: CourierApiUrls;
}

/** Holds keys by storage key when sessionStorage is blocked. Lost on reload. */
const memoryKeys = new Map<string, string>();

function readSessionApiKey(scope: ApiKeyScope): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const storageKey = apiKeyStorageKey(scope);
  const inMemory = memoryKeys.get(storageKey);
  if (inMemory) return inMemory;
  try {
    return window.sessionStorage.getItem(storageKey) || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Saves the override for one environment, or clears that environment's key when the
 * value is empty. Returns false if the browser blocked sessionStorage and a reload would
 * lose a key, this one or another environment's: they then work on this page only.
 */
export function writeSessionApiKey(value: string | undefined, scope: ApiKeyScope): boolean {
  if (typeof window === 'undefined') return false;
  const key = value?.trim();
  const storageKey = apiKeyStorageKey(scope);
  memoryKeys.delete(storageKey);
  try {
    if (key) window.sessionStorage.setItem(storageKey, key);
    else window.sessionStorage.removeItem(storageKey);
  } catch {
    if (key) memoryKeys.set(storageKey, key);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return memoryKeys.size === 0;
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** The override saved for this environment, or undefined to use the server's default key. */
export function useSessionApiKey(scope: ApiKeyScope): string | undefined {
  return useSyncExternalStore(subscribe, () => readSessionApiKey(scope), () => undefined);
}
