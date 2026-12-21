/**
 * Page metadata helpers shared by the layouts, the OG image endpoint and the sitemap.
 */

/** Google cuts titles past ~60 characters in its results. */
export const TITLE_MAX = 60;
const SUFFIX = " | Codename";

/**
 * The `<title>` for a page: `title` as given when it fits in TITLE_MAX characters;
 * otherwise without the " | Codename" suffix, and as a last resort cut at a word
 * boundary with an ellipsis. Articles can set a shorter `seoTitle` in their
 * frontmatter so the fallback never has to cut them.
 */
export function fitTitle(title) {
  if ([...title].length <= TITLE_MAX) return title;
  const bare = title.endsWith(SUFFIX) ? title.slice(0, -SUFFIX.length) : title;
  if ([...bare].length <= TITLE_MAX) return bare;
  const cut = [...bare].slice(0, TITLE_MAX - 1).join("");
  const word = cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s:;,.·|–-]+$/, "");
  return `${word || cut}…`;
}

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
/** Default share image (1200×630) for pages without their own. */
export const DEFAULT_OG_IMAGE = "/og-default.png";

/**
 * Public URL of the 1200×630 share image built from `source`, a path under /public
 * (e.g. an article's cover). The images are cropped by src/pages/og/[...path].ts.
 * Without a source, the default image.
 */
export function ogImageUrl(source, site = "https://codename.cl") {
  if (!source) return `${site}${DEFAULT_OG_IMAGE}`;
  if (/^https?:\/\//.test(source)) return source;
  return `${site}/og${source.replace(/\.[a-z0-9]+$/i, "")}.jpg`;
}
