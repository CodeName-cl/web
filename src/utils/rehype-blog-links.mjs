import rehypeRaw from "rehype-raw";

const BLOG_PATH = /[\\/]src[\\/]content[\\/]blog[\\/]/;
const SAME_TAB = /^(#|mailto:|tel:)/i;

function openLinksInNewTab(node) {
  if (node.type === "element" && node.tagName === "a") {
    const href = String(node.properties?.href ?? "").trim();
    if (href && !SAME_TAB.test(href)) {
      const rel = [node.properties.rel ?? []].flat();
      node.properties.target = "_blank";
      node.properties.rel = [...new Set([...rel, "noopener", "noreferrer"])];
    }
  }
  for (const child of node.children ?? []) openLinksInNewTab(child);
}

/**
 * Opens the links in the body of blog articles in a new tab, except same-page
 * anchors, `mailto:` and `tel:`. Other Markdown (the docs) is left untouched.
 *
 * Astro parses the HTML written inside Markdown only after the user plugins
 * run, so it is parsed here first: some articles write their links as `<a>`.
 */
export default function rehypeBlogLinks() {
  const parseRawHtml = rehypeRaw();
  return (tree, file) => {
    if (!BLOG_PATH.test(file.path ?? "")) return;
    const parsed = parseRawHtml(tree, file);
    openLinksInNewTab(parsed);
    return parsed;
  };
}
