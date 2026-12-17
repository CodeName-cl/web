// Pure functions of `npm run radar:pull`: from a Radar entry to the files of the blog.

export const AUTHOR = { name: "Ricardo Silva", url: "https://www.linkedin.com/in/rickyoncode" };
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The slug comes from outside and becomes a path: only lowercase letters, numbers and hyphens. */
export function checkSlug(slug) {
  if (typeof slug !== "string" || slug.length > 120 || !SLUG.test(slug)) throw new Error(`Slug inválido: ${JSON.stringify(slug)}`);
  return slug;
}

/** The image's extension by its first bytes; `null` if it is not a JPEG, PNG or WebP. */
export function imageExtension(bytes) {
  const ascii = (start, end) => String.fromCharCode(...bytes.slice(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

/** The day in Chile, as the frontmatter writes it (YYYY-MM-DD). */
export function chileanDay(iso) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date(iso));
}

const escapeHtml = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const oneLine = (text) => text.replace(/\s+/g, " ").trim();
// A JSON string is also a valid YAML one, with its quotes escaped.
const yaml = (text) => JSON.stringify(oneLine(text));

function link(url, text) {
  return url && /^https:\/\//.test(url) ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>` : escapeHtml(text);
}

function creditLine(credit) {
  if (!credit) return "";
  const author = credit.photographer ? `Foto de ${link(credit.photographerUrl, credit.photographer)} en ` : "Foto de ";
  return `<small>${author}${link(credit.pageUrl, credit.bank === "pexels" ? "Pexels" : credit.bank)}</small>\n`;
}

/** The article's Markdown file. `date`: YYYY-MM-DD; `image`: its path on the site. */
export function articleFile(post, { image, date }) {
  const alt = oneLine(post.cover?.alt || post.title).replace(/[[\]\\]/g, "");
  return `---
title: ${yaml(post.title)}
description: ${yaml(post.metaDescription)}
date: ${date}
author:
  name: ${yaml(AUTHOR.name)}
  url: ${yaml(AUTHOR.url)}
image: ${yaml(image)}
tags: [${post.tags.map(yaml).join(", ")}]
radarId: ${yaml(post.id)}
---

![${escapeHtml(alt)}](${image})
${creditLine(post.cover?.credit)}
${
    // Astro renders the HTML inside Markdown, and this text comes from outside: none gets through.
    post.markdown.replaceAll("<", "&lt;").trim()
  }
`;
}

/** The Radar id of an article, from its frontmatter; `null` if it was not brought from Radar. */
export function radarIdOf(file) {
  const [, frontmatter = ""] = file.split(/^---$/m);
  return frontmatter.match(/^radarId:\s*"?([^"\s]+)"?\s*$/m)?.[1] ?? null;
}

/** The date an article already has, so updating it does not move it. */
export function dateOf(file) {
  const [, frontmatter = ""] = file.split(/^---$/m);
  return frontmatter.match(/^date:\s*(\d{4}-\d{2}-\d{2})/m)?.[1] ?? null;
}

/** The JSON-RPC answer, whether it comes as JSON or as an event stream. */
export function rpcAnswer(body) {
  const data = body.trimStart().startsWith("{")
    ? body
    : body
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .at(-1);
  if (!data) throw new Error("Radar no respondió lo esperado.");
  return JSON.parse(data);
}
