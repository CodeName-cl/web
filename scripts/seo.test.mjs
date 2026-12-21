import assert from "node:assert/strict";
import test from "node:test";
import { hreflangLinks } from "../src/utils/seo.mjs";

test("reads the hreflang alternates of a page", () => {
  const html =
    '<link rel="canonical" href="https://codename.cl/blog/a/">' +
    '<link rel="alternate" hreflang="es" href="https://codename.cl/blog/a/">' +
    '<link rel="alternate" hreflang="en" href="https://codename.cl/en/blog/b/">' +
    '<link rel="alternate" hreflang="x-default" href="https://codename.cl/blog/a/">' +
    '<link rel="alternate" type="application/rss+xml" href="/rss.xml">';
  assert.deepEqual(hreflangLinks(html), [
    { lang: "es", url: "https://codename.cl/blog/a/" },
    { lang: "en", url: "https://codename.cl/en/blog/b/" },
    { lang: "x-default", url: "https://codename.cl/blog/a/" },
  ]);
});

test("returns nothing for a page without a translation", () => {
  assert.deepEqual(hreflangLinks('<link rel="canonical" href="https://codename.cl/docs/">'), []);
});
