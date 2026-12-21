import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { OG_HEIGHT, OG_WIDTH } from "../../utils/meta.mjs";

/**
 * Share images (og:image) cropped to 1200×630 from each article's or doc's
 * `ogImage` (or its cover `image`). `ogImageUrl()` builds the matching URL:
 * /images/blog/x/portada.webp → /og/images/blog/x/portada.jpg.
 */
export const getStaticPaths = (async () => {
  const entries = [...(await getCollection("blog")), ...(await getCollection("docs"))];
  const sources = new Set(entries.map((entry) => entry.data.ogImage ?? entry.data.image));
  return [...sources].map((source) => ({
    params: { path: `${source.slice(1).replace(/\.[a-z0-9]+$/i, "")}.jpg` },
    props: { source },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  // The build runs from the project root; the bundled endpoint has no stable import.meta.url.
  const file = join(process.cwd(), "public", props.source);
  const image = await sharp(await readFile(file))
    .resize(OG_WIDTH, OG_HEIGHT, { fit: "cover", position: "attention" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg" } });
};
