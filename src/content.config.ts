import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    author: z.object({
      name: z.string(),
      url: z.string().url(),
    }),
    image: z.string(),
    // Shorter <title> for search results (≤60 characters); the H1 keeps `title`.
    seoTitle: z.string().max(60).optional(),
    // Share image (path under /public); cropped to 1200×630. Defaults to `image`.
    ogImage: z.string().optional(),
    // Date of the last relevant edit; the sitemap's lastmod uses it over `date`.
    updated: z.date().optional(),
    tags: z.array(z.string()).default([]),
    // The entry's id in Radar, on the ones brought by `npm run radar:pull`.
    radarId: z.string().optional(),
    // On English posts: slug of the Spanish original. Pairs both versions for
    // hreflang and the browser-language redirect (slugs differ per language).
    translationOf: z.string().optional(),
  }),
});

const docs = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/docs" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    author: z.object({
      name: z.string(),
      url: z.string().url(),
    }),
    image: z.string(),
    // Shorter <title> for search results (≤60 characters); the H1 keeps `title`.
    seoTitle: z.string().max(60).optional(),
    // Share image (path under /public); cropped to 1200×630. Defaults to `image`.
    ogImage: z.string().optional(),
    // Date of the last relevant edit; the sitemap's lastmod uses it over `date`.
    updated: z.date().optional(),
    tags: z.array(z.string()).default([]),
    // Optional explainer video shown above the title (path under /public).
    video: z.string().optional(),
    videoPoster: z.string().optional(),
  }),
});

export const collections = { blog, docs };
