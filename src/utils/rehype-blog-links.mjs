import rehypeRaw from "rehype-raw";

const BLOG_PATH = /[\\/]src[\\/]content[\\/]blog[\\/]/;
const ENGLISH_PATH = /[\\/]blog[\\/]en[\\/]/;
const SAME_TAB = /^(#|mailto:|tel:)/i;

/** Text only screen readers get; sighted readers see the arrow drawn in CSS. */
const newTabHint = (text) => ({
  type: "element",
  tagName: "span",
  properties: { className: ["sr-only"] },
  children: [{ type: "text", value: ` ${text}` }],
});

function openLinksInNewTab(node, hint) {
  if (node.type === "element" && node.tagName === "a") {
    const href = String(node.properties?.href ?? "").trim();
    if (href && !SAME_TAB.test(href)) {
      const rel = [node.properties.rel ?? []].flat();
      node.properties.target = "_blank";
      node.properties.rel = [...new Set([...rel, "noopener", "noreferrer"])];
      node.children.push(newTabHint(hint));
    }
  }
  for (const child of node.children ?? []) openLinksInNewTab(child, hint);
}

/**
 * Opens the links in the body of blog articles in a new tab, except same-page
 * anchors, `mailto:` and `tel:`, and tells screen readers so. Other Markdown
 * (the docs) is left untouched.
 *
 * Astro parses the HTML written inside Markdown only after the user plugins
 * run, so it is parsed here first: some articles write their links as `<a>`.
 */
export default function rehypeBlogLinks() {
  const parseRawHtml = rehypeRaw();
  return (tree, file) => {
    if (!BLOG_PATH.test(file.path ?? "")) return;
    const parsed = parseRawHtml(tree, file);
    openLinksInNewTab(parsed, ENGLISH_PATH.test(file.path) ? "(opens in a new tab)" : "(se abre en otra pestaña)");
    return parsed;
  };
}
