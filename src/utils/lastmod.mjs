import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * `lastmod` for each sitemap URL:
 *   - articles and docs: their `updated` date, or `date` (frontmatter);
 *   - blog/docs indexes: the newest of their entries and of the page itself;
 *   - any other page: the last commit that touched its source in src/pages;
 *   - otherwise (no git history): the build date.
 */
export function createLastmod(root = process.cwd(), lastCommit = gitLastCommit(root)) {
  const content = (dir) => frontmatterDates(join(root, "src/content", dir));
  const blogEs = content("blog/es");
  const blogEn = content("blog/en");
  const docs = content("docs");
  const newest = (...dates) => dates.flat().filter(Boolean).sort().at(-1);
  const buildDate = new Date().toISOString();

  return function lastmod(url) {
    const path = new URL(url).pathname.replace(/^\/|\/$/g, "");
    const parts = path.split("/");
    const source = pageSource(root, path);
    const sourceDate = source && lastCommit(source);

    let date;
    if (parts[0] === "blog" && parts.length === 2) date = blogEs.get(parts[1]);
    else if (parts[0] === "en" && parts[1] === "blog" && parts.length === 3) date = blogEn.get(parts[2]);
    else if (parts[0] === "docs" && parts.length === 2) date = docs.get(parts[1]);
    else if (path === "blog") date = newest(sourceDate, [...blogEs.values()]);
    else if (path === "en/blog") date = newest(sourceDate, [...blogEn.values()]);
    else if (path === "docs") date = newest(sourceDate, [...docs.values()]);
    else date = sourceDate;

    return date ?? buildDate;
  };
}

/** slug → ISO date of each Markdown file in `dir` (`updated` wins over `date`). */
export function frontmatterDates(dir) {
  const dates = new Map();
  if (!existsSync(dir)) return dates;
  for (const file of readdirSync(dir)) {
    if (!/\.mdx?$/.test(file)) continue;
    const head = readFileSync(join(dir, file), "utf8").split(/^---$/m)[1] ?? "";
    const field = (name) => head.match(new RegExp(`^${name}:\\s*["']?(\\d{4}-\\d{2}-\\d{2})`, "m"))?.[1];
    const date = field("updated") ?? field("date");
    if (date) dates.set(file.replace(/\.mdx?$/, ""), new Date(`${date}T00:00:00Z`).toISOString());
  }
  return dates;
}

/** The .astro file under src/pages that renders `path`, if there is a static one. */
function pageSource(root, path) {
  const candidates = path ? [`${path}.astro`, `${path}/index.astro`] : ["index.astro"];
  return candidates.map((file) => join("src/pages", file)).find((file) => existsSync(join(root, file)));
}

function gitLastCommit(root) {
  return (file) => {
    try {
      const date = execFileSync("git", ["log", "-1", "--format=%cI", "--", file], { cwd: root, encoding: "utf8" }).trim();
      return date ? new Date(date).toISOString() : undefined;
    } catch {
      return undefined;
    }
  };
}
