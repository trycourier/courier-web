/**
 * The value of `prop` from the last stylesheet rule that matches `el`.
 *
 * jsdom doesn't cascade stylesheet rules into `getComputedStyle`, so tests read
 * the injected `<style>` rules directly. Every rule the preferences components
 * inject for a given property has the same specificity, so the last match wins.
 */
export function stylesheetValue(el: Element, prop: string): string | undefined {
  let value: string | undefined;
  for (const sheet of Array.from(document.styleSheets)) {
    for (const rule of Array.from(sheet.cssRules)) {
      if (!(rule instanceof CSSStyleRule)) continue;
      if (!el.matches(rule.selectorText)) continue;
      const declared = rule.style.getPropertyValue(prop);
      if (declared) value = declared.trim();
    }
  }
  return value;
}
