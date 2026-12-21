/**
 * GitHub Pages sirve cada página como carpeta: /locfix redirige (301) a /locfix/.
 * Las URLs que damos a los buscadores (canonical, hreflang, og:url, sitemap) deben
 * ser la versión final con barra; si no, Google ve "canonical → redirect" y no indexa.
 * No toca URLs con extensión (.xml, .html), con query o hash, ni de otros sitios
 * que no sean codename.cl o productsentinel.com.
 */
const HOSTS = ["codename.cl", "productsentinel.com"];

export function withSlash(url) {
  if (!url) return url;
  let u;
  try { u = new URL(url); } catch { return url; }
  if (!HOSTS.includes(u.hostname)) return url;
  if (u.pathname.endsWith("/") || /\.[a-z0-9]+$/i.test(u.pathname)) return u.href;
  u.pathname += "/";
  return u.href;
}

/**
 * Reads the `<link rel="alternate" hreflang>` tags of a built page, in the
 * `{ lang, url }` shape @astrojs/sitemap expects in `links`. The sitemap's own
 * `i18n` option pairs pages by identical path, which our translated slugs
 * (/blog/envio-unificado-shopify vs /en/blog/unified-shipping-shopify) never
 * have; reading the page keeps the sitemap and the page declaring the same pairs.
 */
export function hreflangLinks(html) {
  const links = [];
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/\brel="alternate"/i.test(tag)) continue;
    const lang = tag.match(/\bhreflang="([^"]+)"/i)?.[1];
    const url = tag.match(/\bhref="([^"]+)"/i)?.[1];
    if (lang && url) links.push({ lang, url });
  }
  return links;
}

const SITE = "https://codename.cl";

/**
 * schema.org BreadcrumbList for the visible breadcrumb of a page.
 * `items` are `{ name, path }` from the home page down to the current page;
 * URLs get the final trailing slash, like the canonical.
 */
export function breadcrumbList(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: withSlash(`${SITE}${path}`),
    })),
  };
}
