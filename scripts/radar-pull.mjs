// `npm run radar:pull`: brings to the blog the entries already published in Radar. Run by hand; it
// only writes files (no commit, no push). Needs RADAR_TOKEN in .env (Radar → Mi IA → Tokens de acceso).
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { articleFile, chileanDay, checkSlug, dateOf, imageExtension, radarIdOf, rpcAnswer } from "./radar-post.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARTICLES = join(ROOT, "src/content/blog/es");
const IMAGES = join(ROOT, "public/images/blog");
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const TIMEOUT_MS = 60_000;

const HELP = `Trae al blog las entradas publicadas en Radar.

  npm run radar:pull                   muestra las nuevas y pregunta cuáles traer
  npm run radar:pull -- --all          trae todas las nuevas
  npm run radar:pull -- --id <id>      trae una
  npm run radar:pull -- --update <id>  vuelve a traer una que ya está (pisa su archivo)
  npm run radar:pull -- --dry-run      muestra lo que haría, sin escribir`;

async function publishedPosts() {
  const token = process.env.RADAR_TOKEN?.trim();
  if (!token) throw new Error("Falta RADAR_TOKEN en .env. Créalo en Radar → Mi IA → «Tokens de acceso para Claude (MCP)».");
  const url = process.env.RADAR_URL?.trim() || "https://radar.codename.cl";
  const response = await fetch(`${url}/mcp`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "get_blog_posts", arguments: { company: process.env.RADAR_COMPANY?.trim() || "codename" } },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 401) throw new Error("Radar no aceptó el token: crea otro en Mi IA y cámbialo en .env.");
  if (!response.ok) throw new Error(`Radar respondió ${response.status}.`);
  const { result, error } = rpcAnswer(await response.text());
  const text = result?.content?.[0]?.text;
  if (error || result?.isError || !text) throw new Error(`Radar no entregó las entradas: ${error?.message ?? text ?? "sin detalle"}`);
  return JSON.parse(text).posts;
}

/** The articles brought before, by their Radar id. */
async function broughtBefore() {
  const brought = new Map();
  for (const name of await readdir(ARTICLES)) {
    if (!/\.mdx?$/.test(name)) continue;
    const file = await readFile(join(ARTICLES, name), "utf8");
    const id = radarIdOf(file);
    if (id) brought.set(id, { slug: name.replace(/\.mdx?$/, ""), date: dateOf(file) });
  }
  return brought;
}

async function coverFile(url) {
  if (!url.startsWith("https://")) throw new Error("La portada no viene por https.");
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`No se pudo bajar la portada (${response.status}).`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error("La portada pesa más de 15 MB.");
  const extension = imageExtension(bytes);
  if (!extension) throw new Error("La portada no es JPEG, PNG ni WebP.");
  return { bytes, extension };
}

async function bring(post, previous, dryRun) {
  if (post.language !== "es") throw new Error("No está en español.");
  // An article that is already out keeps its address and its date.
  const slug = checkSlug(previous?.slug ?? post.slug);
  const article = join(ARTICLES, `${slug}.md`);
  if (!previous && existsSync(article)) throw new Error(`Ya hay otro artículo con la dirección /blog/${slug}/.`);
  if (!post.cover) throw new Error("No tiene portada: elige una foto o termina la imagen en Radar.");
  const { bytes, extension } = await coverFile(post.cover.url);
  const image = `/images/blog/${slug}/portada.${extension}`;
  const text = articleFile(post, { image, date: previous?.date ?? chileanDay(post.publishedAt) });
  if (!dryRun) {
    await mkdir(join(IMAGES, slug), { recursive: true });
    await writeFile(join(IMAGES, slug, `portada.${extension}`), bytes);
    await writeFile(article, text);
  }
  const cover = post.cover.kind === "photo" ? "foto" : "imagen hecha en Radar";
  console.log(`${dryRun ? "Traería" : "✓"} src/content/blog/es/${slug}.md (portada: ${cover})`);
}

async function choose(posts) {
  posts.forEach((post, i) => console.log(`${String(i + 1).padStart(3)}. ${chileanDay(post.publishedAt)}  ${post.title}${post.cover ? "" : "  (sin portada)"}`));
  if (!process.stdin.isTTY) throw new Error("Elige con --id o --all.");
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await prompt.question("\n¿Cuáles traes? (por ejemplo 1,3; «todas»; Enter para ninguna) ")).trim();
  prompt.close();
  if (/^todas?$/i.test(answer)) return posts;
  const numbers = answer.split(/[\s,]+/).filter(Boolean).map(Number);
  if (numbers.some((n) => !Number.isInteger(n) || n < 1 || n > posts.length)) throw new Error("Escribe los números de la lista.");
  return [...new Set(numbers)].map((n) => posts[n - 1]);
}

async function main() {
  const { values } = parseArgs({
    options: { all: { type: "boolean" }, id: { type: "string" }, update: { type: "string" }, "dry-run": { type: "boolean" }, help: { type: "boolean" } },
  });
  if (values.help) return console.log(HELP);
  if (existsSync(join(ROOT, ".env"))) process.loadEnvFile(join(ROOT, ".env"));

  const [posts, brought] = [await publishedPosts(), await broughtBefore()];
  const only = values.update ?? values.id;
  let chosen;
  if (only) {
    chosen = posts.filter((post) => post.id === only);
    if (chosen.length === 0) throw new Error("Radar no tiene una entrada publicada con ese id.");
    if (values.update && !brought.has(only)) throw new Error("Esa entrada todavía no está en el blog: tráela con --id.");
    if (!values.update && brought.has(only)) throw new Error("Esa entrada ya está en el blog: usa --update para volver a traerla.");
  } else {
    const fresh = posts.filter((post) => !brought.has(post.id));
    console.log(`${posts.length} publicadas en Radar; ${fresh.length} sin traer al blog.\n`);
    if (fresh.length === 0) return;
    chosen = values.all ? fresh : await choose(fresh);
  }

  let failed = 0;
  for (const post of chosen) {
    try {
      await bring(post, brought.get(post.id), values["dry-run"]);
    } catch (error) {
      failed += 1;
      console.error(`✗ ${post.title}: ${error.message}`);
    }
  }
  if (chosen.length > failed && !values["dry-run"]) console.log("\nRevísalas con «npm run dev» y abre un PR a dev.");
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
