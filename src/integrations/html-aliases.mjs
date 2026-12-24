import { readdir, copyFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Serves every page at both /x/ and /x.html.
 *
 * The site used /blog/x.html URLs until March 2026; Google and old links still
 * use them. GitHub Pages cannot answer 301, so after the build each
 * `x/index.html` is also written as `x.html`. Both copies declare the same
 * canonical (/x/), so Google treats them as one page.
 */
export default function htmlAliases() {
  return {
    name: "html-aliases",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let count = 0;
        async function walk(folder) {
          for (const entry of await readdir(folder, { withFileTypes: true })) {
            if (!entry.isDirectory() || entry.name.startsWith("_")) continue;
            const sub = join(folder, entry.name);
            const children = await readdir(sub);
            if (children.includes("index.html")) {
              await copyFile(join(sub, "index.html"), `${sub}.html`);
              count++;
            }
            await walk(sub);
          }
        }
        await walk(root);
        logger.info(`wrote ${count} .html aliases`);
      },
    },
  };
}
