import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import htmlAliases from "./src/integrations/html-aliases.mjs";
import rehypeBlogLinks from "./src/utils/rehype-blog-links.mjs";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { hreflangLinks, withSlash } from "./src/utils/seo.mjs";
import { createLastmod } from "./src/utils/lastmod.mjs";

const lastmod = createLastmod(fileURLToPath(new URL(".", import.meta.url)));

const OUT_DIR = new URL("./dist/", import.meta.url);

/** hreflang pairs a built page declares in its <head> (none if it has no translation). */
function builtPageLinks(url) {
  const path = new URL(url).pathname.replace(/^\/|\/$/g, "");
  try {
    return hreflangLinks(readFileSync(new URL(path ? `${path}/index.html` : "index.html", OUT_DIR), "utf8"));
  } catch {
    return [];
  }
}

export default defineConfig({
  site: "https://codename.cl",
  trailingSlash: "never",
  markdown: {
    rehypePlugins: [rehypeBlogLinks],
  },
  integrations: [
    htmlAliases(),
    sitemap({
      // /product-sentinel/* solo redirige a productsentinel.com: no van al sitemap.
      filter: (page) => !page.includes("/product-sentinel/"),
      // Misma URL final que sirve GitHub Pages (con barra), igual que el canonical.
      // lastmod: article date, or the last commit of the page (see lastmod.mjs).
      // Each es/en pair also lists its alternates (xhtml:link), as declared on the page.
      serialize: (item) => {
        const links = builtPageLinks(item.url);
        return { ...item, url: withSlash(item.url), lastmod: lastmod(item.url), ...(links.length && { links }) };
      },
    }),
  ],
  redirects: {
    // The old API-key guide named the wrong APIs (Maps Embed); its content now
    // lives in step 4 of the LocFix setup guide.
    "/docs/como-obtener-api-key-google-maps-shopify": "/docs/locfix-configuracion-inicial/#paso-4",
    // There is no English home page: /en/ used to 404 in Google Search Console.
    // Only typed or old links reach it; the language redirect no longer sends visitors here.
    "/en": "/en/blog/",
  },
  i18n: {
    defaultLocale: "es",
    locales: ["es", "en"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
