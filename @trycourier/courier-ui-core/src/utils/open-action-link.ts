/**
 * Open the link on a message's action button: what a click does when the host doesn't handle it.
 *
 * Web links open in a new tab, like links in a message's preview, so the reader keeps their place
 * and the click's tracking request isn't cut off by the page unloading. The href comes from the
 * message, so any other scheme (`javascript:` above all) is ignored.
 *
 * @internal
 */
export function openActionLink(href?: string): void {
  // A blank link, such as a template variable with no value, and the placeholder "#" both resolve
  // to the page the reader is already on.
  const link = href?.trim();
  if (!link || link === '#') {
    return;
  }

  let url: URL;
  try {
    url = new URL(link, document.baseURI);
  } catch {
    return;
  }

  switch (url.protocol) {
    case 'http:':
    case 'https:':
      window.open(url.href, '_blank', 'noopener,noreferrer');
      break;
    case 'mailto:':
    case 'tel:':
    case 'sms:':
      // These hand off to another app and leave the page where it is. A new tab would stay blank.
      window.location.assign(url.href);
      break;
  }
}
