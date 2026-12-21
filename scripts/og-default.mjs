// Draws public/og-default.png, the 1200×630 share image for pages without their own.
// Run it again after changing the copy or the brand: `node scripts/og-default.mjs`.
// Text uses the system's sans-serif fonts (Lato or similar), since Inter is a web font here.
import { readFileSync } from "node:fs";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const header = readFileSync(new URL("src/components/Header.astro", root), "utf8");
// The Codename wordmark, the same paths as the site header (viewBox 104.2 × 46.06).
const logoPaths = [...header.matchAll(/\bd="([^"]+)"/g)].map((m) => `<path d="${m[1]}"/>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#020617"/><stop offset="0.5" stop-color="#0f172a"/><stop offset="1" stop-color="#020617"/>
    </linearGradient>
    <linearGradient id="cta" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#eb5e28"/><stop offset="1" stop-color="#f97316"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <g transform="translate(80 84) scale(2.6)" fill="#f1f5f9">${logoPaths}</g>
  <rect x="80" y="262" width="96" height="6" rx="3" fill="url(#cta)"/>
  <text x="80" y="350" font-family="Lato, Inter, sans-serif" font-weight="800" font-size="62" fill="#f8fafc" letter-spacing="-1">Apps para tiendas Shopify</text>
  <text x="80" y="428" font-family="Lato, Inter, sans-serif" font-weight="400" font-size="34" fill="#94a3b8">Envíos, direcciones, facturación y catálogo,</text>
  <text x="80" y="474" font-family="Lato, Inter, sans-serif" font-weight="400" font-size="34" fill="#94a3b8">hechas en Chile por Codename.</text>
  <text x="80" y="566" font-family="DejaVu Sans Mono, JetBrains Mono, monospace" font-size="22" fill="#6366f1" letter-spacing="3">CODENAME.CL</text>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(new URL("public/og-default.png", root).pathname);
console.log("public/og-default.png written");
