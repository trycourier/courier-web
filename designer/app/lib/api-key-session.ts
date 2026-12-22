'use client';

import { useSyncExternalStore } from 'react';
import { API_KEY_STORAGE_KEY, parseStoredApiKey } from './api-key-scrub';
import { API_ENVIRONMENT_PRESETS, resolveApiEnvironment, type ApiEnvironment } from './api-urls';

/**
 * The optional API key override lives in sessionStorage, never in the URL.
 *
 * A key in the query string ends up in browser history, in shared links, and in
 * the page URL that analytics (Google Tag Manager, loaded in app/layout.tsx)
 * records. sessionStorage is per tab and is cleared when the tab closes.
 * Legacy ?apiKey= links are moved here by API_KEY_SCRUB_SCRIPT (app/layout.tsx).
 *
 * The key is stored with the environment it was saved for and only applies there,
 * so a staging key is never sent to production.
 */
const CHANGE_EVENT = 'courier-designer:apiKey-change';

/** The environment a key belongs to. Custom environments are told apart by REST URL. */
export interface ApiKeyScope {
  env: ApiEnvironment;
  courierRest: string;
}

/** Holds the stored value when sessionStorage is blocked. Lost on reload. */
let memoryValue: string | null = null;

function readRaw(): string | null {
  if (memoryValue !== null) return memoryValue;
  try {
    return window.sessionStorage.getItem(API_KEY_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function readSessionApiKey({ env, courierRest }: ApiKeyScope): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const stored = parseStoredApiKey(readRaw());
  if (!stored || resolveApiEnvironment(stored.env ?? null) !== env) return undefined;
  if (env === 'custom') {
    const storedRest = stored.courierRest?.trim() || API_ENVIRONMENT_PRESETS.production.courier.rest;
    if (storedRest !== courierRest) return undefined;
  }
  return stored.key;
}

/**
 * Saves the override for one environment, or clears it when the value is empty.
 * Returns false if the browser blocked sessionStorage: the key then works on this
 * page but does not survive a reload.
 */
export function writeSessionApiKey(value: string | undefined, scope?: ApiKeyScope): boolean {
  if (typeof window === 'undefined') return false;
  const key = value?.trim();
  const raw = key ? JSON.stringify({ key, ...scope }) : null;
  let persisted = true;
  memoryValue = null;
  try {
    if (raw) window.sessionStorage.setItem(API_KEY_STORAGE_KEY, raw);
    else window.sessionStorage.removeItem(API_KEY_STORAGE_KEY);
  } catch {
    memoryValue = raw;
    persisted = !raw;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return persisted;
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
