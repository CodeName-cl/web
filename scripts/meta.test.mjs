import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createLastmod, frontmatterDates } from "../src/utils/lastmod.mjs";
import { fitTitle, ogImageUrl } from "../src/utils/meta.mjs";

test("keeps titles that fit in 60 characters", () => {
  assert.equal(fitTitle("Blog | Codename"), "Blog | Codename");
});

test("drops the suffix before cutting a long title", () => {
  const title = "El costo oculto de las direcciones mal escritas en Shopify | Codename";
  assert.equal(fitTitle(title), "El costo oculto de las direcciones mal escritas en Shopify");
});

test("cuts at a word boundary as a last resort", () => {
  const title = fitTitle("Meta ya recibe tus productos de Shopify por defecto: dónde revisarlo | Codename");
  assert.ok([...title].length <= 60);
  assert.equal(title, "Meta ya recibe tus productos de Shopify por defecto: dónde…");
});

test("points share images at their 1200×630 crop, or at the default", () => {
  assert.equal(ogImageUrl("/images/blog/a/portada.webp"), "https://codename.cl/og/images/blog/a/portada.jpg");
  assert.equal(ogImageUrl(), "https://codename.cl/og-default.png");
});

test("dates sitemap URLs from frontmatter, page commits or the build", () => {
  const root = mkdtempSync(join(tmpdir(), "lastmod-"));
  mkdirSync(join(root, "src/content/blog/es"), { recursive: true });
  mkdirSync(join(root, "src/pages/blog"), { recursive: true });
  writeFileSync(join(root, "src/content/blog/es/a.md"), "---\ntitle: A\ndate: 2025-01-02\n---\n");
  writeFileSync(join(root, "src/content/blog/es/b.md"), "---\ndate: 2025-01-02\nupdated: 2026-03-04\n---\n");
  writeFileSync(join(root, "src/pages/blog/index.astro"), "");
  writeFileSync(join(root, "src/pages/privacidad.astro"), "");

  assert.equal(frontmatterDates(join(root, "src/content/blog/es")).get("b"), "2026-03-04T00:00:00.000Z");

  const commits = { "src/pages/privacidad.astro": "2026-11-08T10:00:00.000Z", "src/pages/blog/index.astro": "2025-06-01T00:00:00.000Z" };
  const lastmod = createLastmod(root, (file) => commits[file]);
  assert.equal(lastmod("https://codename.cl/blog/a/"), "2025-01-02T00:00:00.000Z");
  assert.equal(lastmod("https://codename.cl/blog/"), "2026-03-04T00:00:00.000Z");
  assert.equal(lastmod("https://codename.cl/privacidad/"), "2026-11-08T10:00:00.000Z");
  assert.match(lastmod("https://codename.cl/sin-fuente/"), /^\d{4}-\d{2}-\d{2}T/);
});
