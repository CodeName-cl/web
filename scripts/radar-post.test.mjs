import assert from "node:assert/strict";
import test from "node:test";
import { articleFile, chileanDay, checkSlug, dateOf, imageExtension, radarIdOf, rpcAnswer } from "./radar-post.mjs";

const post = {
  id: "110ef1fd-4975",
  title: 'Canvas: "todo" en una vista',
  metaDescription: "Línea uno\nlínea dos",
  tags: ["Temas", "Sidekick"],
  markdown: "Hola <script>alert(1)</script>\n\n## Qué significa para ti\n\nFuente: [Shopify](https://shopify.com)",
  cover: { alt: "Un [escritorio]", credit: null },
};
const options = { image: "/images/blog/canvas/portada.jpg", date: "2026-12-15" };

test("writes the frontmatter escaped and the body after the cover", () => {
  const file = articleFile(post, options);
  assert.match(file, /^---\ntitle: "Canvas: \\"todo\\" en una vista"\ndescription: "Línea uno línea dos"\ndate: 2026-12-15\n/);
  assert.match(file, /tags: \["Temas", "Sidekick"\]\nradarId: "110ef1fd-4975"\n---\n\n!\[Un escritorio\]\(\/images\/blog\/canvas\/portada\.jpg\)/);
  assert.match(file, /\n\n## Qué significa para ti\n/);
  assert.equal(radarIdOf(file), "110ef1fd-4975");
  assert.equal(dateOf(file), "2026-12-15");
});

test("lets no HTML from the entry through", () => {
  assert.doesNotMatch(articleFile(post, options), /<script/);
});

test("shows the photo's credit with its links, only https ones", () => {
  const credit = { photographer: "Ana <b>", photographerUrl: "https://www.pexels.com/@ana", pageUrl: "javascript:alert(1)", bank: "pexels" };
  const file = articleFile({ ...post, cover: { alt: "", credit } }, options);
  assert.match(file, /<small>Foto de <a href="https:\/\/www\.pexels\.com\/@ana"[^>]*>Ana &lt;b&gt;<\/a> en Pexels<\/small>/);
  assert.doesNotMatch(file, /javascript:/);
});

test("only takes the id from the frontmatter", () => {
  assert.equal(radarIdOf('---\ntitle: "Otro"\n---\n\nradarId: "x"\n'), null);
});

test("rejects slugs that are not a plain name", () => {
  assert.equal(checkSlug("canvas-nuevo-editor"), "canvas-nuevo-editor");
  for (const slug of ["../x", "a/b", "Canvas", "", "a--b", undefined]) assert.throws(() => checkSlug(slug));
});

test("knows the image by its bytes", () => {
  assert.equal(imageExtension(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)), "jpg");
  assert.equal(imageExtension(new TextEncoder().encode("<html>")), null);
});

test("uses the day in Chile", () => {
  assert.equal(chileanDay("2026-12-16T01:30:00Z"), "2026-12-15");
});

test("reads the answer as JSON or as an event stream", () => {
  assert.deepEqual(rpcAnswer('{"result":1}'), { result: 1 });
  assert.deepEqual(rpcAnswer('event: message\ndata: {"result":2}\n\n'), { result: 2 });
});
