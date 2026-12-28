import assert from "node:assert/strict";
import test from "node:test";
import rehypeBlogLinks from "../src/utils/rehype-blog-links.mjs";

const BLOG_FILE = "/repo/src/content/blog/es/post.md";

const link = (href, properties = {}) => ({
  type: "element",
  tagName: "a",
  properties: { href, ...properties },
  children: [{ type: "text", value: "link" }],
});

/** Runs the plugin on a paragraph holding `node` and returns the resulting link's properties. */
function run(node, path = BLOG_FILE) {
  const tree = { type: "root", children: [{ type: "element", tagName: "p", properties: {}, children: [node] }] };
  const result = rehypeBlogLinks()(tree, { path }) ?? tree;
  return result.children[0].children[0].properties;
}

const NEW_TAB = { target: "_blank", rel: ["noopener", "noreferrer"] };

test("opens external links in a new tab, in both languages", () => {
  const href = "https://changelog.shopify.com/posts/x";
  assert.deepEqual(run(link(href)), { href, ...NEW_TAB });
  assert.deepEqual(run(link(href), "/repo/src/content/blog/en/post.md"), { href, ...NEW_TAB });
});

test("opens links to other pages of the site in a new tab", () => {
  for (const href of ["/blog/envio-unificado-shopify/", "/#contact", "https://codename.cl/locfix/"]) {
    assert.deepEqual(run(link(href)), { href, ...NEW_TAB });
  }
});

test("leaves same-page anchors, mailto: and tel: as they are", () => {
  for (const href of ["#contact", "mailto:soporte@codename.cl", "tel:+56912345678"]) {
    assert.deepEqual(run(link(href)), { href });
  }
});

test("covers links written as HTML inside the Markdown", () => {
  const raw = { type: "raw", value: '<a href="https://tinypng.com" target="_blank">TinyPNG</a>' };
  assert.deepEqual(run(raw), { href: "https://tinypng.com", ...NEW_TAB });
});

test("keeps other rel values without repeating any", () => {
  const { rel } = run(link("https://example.com", { rel: ["nofollow", "noopener"] }));
  assert.deepEqual(rel, ["nofollow", "noopener", "noreferrer"]);
});

test("does not change Markdown outside the blog", () => {
  const href = "https://example.com";
  assert.deepEqual(run(link(href), "/repo/src/content/docs/guide.md"), { href });
});
