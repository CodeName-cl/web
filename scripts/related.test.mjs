import assert from "node:assert/strict";
import test from "node:test";
import { appsOf, postsAboutApp, relatedMap } from "../src/utils/related.mjs";

const post = (slug, tags, date) => ({ slug, tags, date: new Date(date) });

test("finds the apps a post is about from its tags", () => {
  assert.deepEqual(appsOf(["shopify", "Ship Smart", "LocFix"]).map((app) => app.key), ["locfix", "ship-smart"]);
  assert.deepEqual(appsOf(["ship-smart"]).map((app) => app.key), ["ship-smart"]);
  assert.deepEqual(appsOf(["shopify", "ecommerce"]), []);
});

test("prefers posts about the same app over posts sharing only generic tags", () => {
  const posts = [
    post("a", ["shopify", "locfix"], "2025-01-01"),
    post("b", ["shopify", "ecommerce"], "2026-01-01"),
    post("c", ["locfix", "checkout"], "2024-01-01"),
    post("d", ["shopify"], "2026-02-01"),
  ];
  assert.equal(relatedMap(posts, 1).get("a")[0].slug, "c");
});

test("never relates a post to itself and gives every post incoming links", () => {
  const posts = [
    post("a", ["shopify", "locfix"], "2025-01-01"),
    post("b", ["locfix"], "2025-02-01"),
    post("c", ["locfix"], "2025-03-01"),
    post("d", ["speed"], "2025-04-01"),
    post("e", ["ai"], "2025-05-01"),
  ];
  const related = relatedMap(posts, 3);
  const incoming = new Map(posts.map((p) => [p.slug, 0]));
  for (const [slug, picks] of related) {
    assert.equal(picks.length, 3);
    assert.ok(!picks.some((p) => p.slug === slug));
    for (const p of picks) incoming.set(p.slug, incoming.get(p.slug) + 1);
  }
  for (const [slug, count] of incoming) assert.ok(count >= 2, `${slug} gets ${count} links`);
});

test("lists the posts about an app, newest first", () => {
  const posts = [
    post("old", ["locfix"], "2024-01-01"),
    post("other", ["billboost"], "2025-01-01"),
    post("new", ["LocFix"], "2026-01-01"),
  ];
  assert.deepEqual(postsAboutApp("locfix", posts).map((p) => p.slug), ["new", "old"]);
});
