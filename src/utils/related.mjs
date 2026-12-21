/**
 * Internal linking between blog posts, docs and app landings, so every article
 * gets (and gives) enough internal links for Google to crawl and index it.
 *
 * Works on plain `{ slug, tags, date }` objects so it can be unit-tested
 * without Astro's content collections.
 */

/** Our apps, the tags that mark a post or doc as being about them, and their pages. */
export const APPS = [
  {
    key: "locfix",
    name: "LocFix AI",
    tags: ["locfix"],
    landing: "/locfix",
    docs: ["locfix-configuracion-inicial"],
  },
  {
    key: "ship-smart",
    name: "Ship Smart",
    tags: ["ship smart", "ship-smart", "envío-unificado"],
    docs: ["ship-smart-configuracion-inicial", "ship-smart-envio-unificado"],
  },
  {
    key: "billboost",
    name: "BillBoost",
    tags: ["billboost"],
    docs: ["billboost-byf-configuracion-inicial"],
  },
];

// Tags almost every post has: sharing them says nothing about the topic.
const GENERIC_TAGS = new Set(["shopify", "ecommerce"]);

const normalize = (tag) => tag.trim().toLowerCase().replace(/[-_]+/g, " ");

/**
 * Apps a post or doc is about, from its tags.
 * @param {string[]} [tags]
 */
export function appsOf(tags = []) {
  const own = new Set(tags.map(normalize));
  return APPS.filter((app) => app.tags.some((tag) => own.has(normalize(tag))));
}

function topicTags(tags = []) {
  return new Set(tags.map(normalize).filter((tag) => !GENERIC_TAGS.has(tag)));
}

/**
 * How related two posts are: sharing an app weighs more than sharing a tag.
 */
export function relatedness(a, b) {
  const appsA = new Set(appsOf(a.tags).map((app) => app.key));
  const sharedApps = appsOf(b.tags).filter((app) => appsA.has(app.key)).length;
  const tagsA = topicTags(a.tags);
  const sharedTags = [...topicTags(b.tags)].filter((tag) => tagsA.has(tag)).length;
  return sharedApps * 3 + sharedTags;
}

/**
 * The `count` posts most related to each post, among `posts` (same language):
 * slug -> related posts. Ties go to the post the others link to least, then
 * to the newest one: that spreads the links so no post is left without
 * incoming ones.
 * @template {{ slug: string, tags: string[], date: Date }} T
 * @param {T[]} posts
 * @param {number} [count]
 * @returns {Map<string, T[]>}
 */
export function relatedMap(posts, count = 3) {
  const incoming = new Map(posts.map((p) => [p.slug, 0]));
  const result = new Map();
  // Oldest first, so the newest posts (already linked from the home page)
  // are the ones that take whatever is left.
  const ordered = [...posts].sort((a, b) => a.date - b.date || a.slug.localeCompare(b.slug));
  for (const post of ordered) {
    const picks = posts
      .filter((other) => other.slug !== post.slug)
      .map((other) => ({ other, score: relatedness(post, other) }))
      .sort(
        (x, y) =>
          y.score - x.score ||
          incoming.get(x.other.slug) - incoming.get(y.other.slug) ||
          y.other.date - x.other.date ||
          x.other.slug.localeCompare(y.other.slug),
      )
      .slice(0, count)
      .map(({ other }) => other);
    for (const pick of picks) incoming.set(pick.slug, incoming.get(pick.slug) + 1);
    result.set(post.slug, picks);
  }
  return result;
}

/**
 * Posts about a given app (by key), newest first.
 * @template {{ tags: string[], date: Date }} T
 * @param {string} appKey
 * @param {T[]} posts
 * @returns {T[]}
 */
export function postsAboutApp(appKey, posts) {
  return posts
    .filter((post) => appsOf(post.tags).some((app) => app.key === appKey))
    .sort((a, b) => b.date - a.date);
}
