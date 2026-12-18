import { CourierPreferencesThemeManager } from "../types/courier-preferences-theme-manager";

/**
 * Marks an element with the theme it's styled from. The components style
 * themselves with `<style>` tags in the light DOM, which apply to the whole
 * document, so two `<courier-preferences>` running different themes need rules
 * that only match their own elements.
 */
export const THEME_SCOPE_ATTRIBUTE = 'data-courier-preferences-theme';

const scopeIds = new WeakMap<CourierPreferencesThemeManager, string>();
let nextScopeId = 0;

/** A stable id for a theme manager. Every element sharing the manager shares the id. */
export function getThemeScope(manager: CourierPreferencesThemeManager): string {
  let id = scopeIds.get(manager);
  if (!id) {
    id = String(++nextScopeId);
    scopeIds.set(manager, id);
  }
  return id;
}

/**
 * Selector for `tag` elements in one theme scope. The attribute sits inside
 * `:where()` so the rule keeps the specificity of a bare tag selector, and host
 * CSS that overrides these classes keeps winning as before.
 */
export function scopedTag(tag: string, scope: string): string {
  return `${tag}:where([${THEME_SCOPE_ATTRIBUTE}="${scope}"])`;
}

const scopedStyles = new Map<string, { el: HTMLStyleElement; users: number }>();

/**
 * Get (or create) the `<style>` for one component in one theme scope. Each call
 * must be paired with `releaseScopedStyle`; the tag is removed when its last
 * user lets go, so mounting and unmounting doesn't pile up styles.
 *
 * Leave out `css` to hold the tag in place without writing to it, for example
 * on behalf of children that come and go. A component that passes `css` keeps
 * the tag's content current.
 */
export function acquireScopedStyle(component: string, scope: string, css?: string): HTMLStyleElement {
  const key = `${component}:${scope}`;
  let entry = scopedStyles.get(key);
  if (!entry) {
    const el = document.createElement('style');
    el.setAttribute(`data-${component}`, '');
    el.setAttribute(THEME_SCOPE_ATTRIBUTE, scope);
    entry = { el, users: 0 };
    scopedStyles.set(key, entry);
  }
  // A held tag can miss theme changes while no component is using it.
  if (css !== undefined && entry.el.textContent !== css) {
    entry.el.textContent = css;
  }
  if (!entry.el.isConnected) {
    document.head.appendChild(entry.el);
  }
  entry.users++;
  return entry.el;
}

export function releaseScopedStyle(component: string, scope: string): void {
  const key = `${component}:${scope}`;
  const entry = scopedStyles.get(key);
  if (!entry) return;
  entry.users--;
  if (entry.users > 0) return;
  // Wait a microtask before removing. A re-render drops every section and topic
  // and adds new ones in the same task; removing the tag right away would
  // re-create it at the end of <head>, ahead of host CSS added after it.
  queueMicrotask(() => {
    if (scopedStyles.get(key) === entry && entry.users <= 0) {
      entry.el.remove();
      scopedStyles.delete(key);
    }
  });
}
