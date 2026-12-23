/**
 * Runs after `next build`. Every page is static, so its inline scripts are known:
 * this lists their hashes in a strict Content-Security-Policy, written into the
 * page itself. An injected script has no matching hash and never runs.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SCRIPT_TAG = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;

/** Inline scripts the browser would execute. JSON-LD is data, and `src` scripts are covered by 'self'. */
export function inlineScripts(html) {
  return [...html.matchAll(SCRIPT_TAG)]
    .filter(([, attributes]) => !/\bsrc=/.test(attributes) && !/type="application\/(ld\+)?json"/.test(attributes))
    .map(([, , code]) => code);
}

export function policyFor(html) {
  const hashes = [...new Set(inlineScripts(html))].map(
    (code) => `'sha256-${createHash("sha256").update(code, "utf8").digest("base64")}'`,
  );
  return [
    "default-src 'none'",
    ["script-src 'self'", ...hashes].join(" "),
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

export function withPolicy(html) {
  if (html.includes('http-equiv="Content-Security-Policy"')) throw new Error("This page already has a policy");
  if (!html.includes("<head>")) throw new Error("No <head> to write the policy into");
  return html.replace("<head>", () => `<head><meta http-equiv="Content-Security-Policy" content="${policyFor(html)}"/>`);
}

async function htmlIn(folder) {
  if (!existsSync(folder)) return [];
  const files = await readdir(folder, { recursive: true });
  return files.filter((file) => file.endsWith(".html")).map((file) => path.join(folder, file));
}

/**
 * On Vercel, an adapter moves the pages to `output` at the end of `next build`.
 * Everywhere else they stay in `server`. Both keep a separate 404 page for the host.
 */
async function builtPages(root) {
  const moved = await htmlIn(path.join(root, "output", "functions"));
  if (moved.length > 0) return [...moved, path.join(root, "output", "static", "404.html")];

  const pages = await htmlIn(path.join(root, "server", "app"));
  if (pages.length > 0) return [...pages, path.join(root, "server", "pages", "404.html")];

  throw new Error(`No static page found in ${root}`);
}

/** The adapter notes the size of each page next to it: keep that true. */
async function updateSize(page, size) {
  const file = page.replace(/\.prerender-fallback\.html$/, ".prerender-config.json");
  if (file === page || !existsSync(file)) return;
  const config = JSON.parse(await readFile(file, "utf8"));
  if (config.initialMetadata?.htmlSize === undefined) return;
  const initialMetadata = { ...config.initialMetadata, htmlSize: size };
  await writeFile(file, JSON.stringify({ ...config, initialMetadata }));
}

/** Writes the policy into every page of the build, and returns their paths. */
export async function protectBuild(root) {
  const pages = await builtPages(root);
  await Promise.all(
    pages.map(async (page) => {
      const html = withPolicy(await readFile(page, "utf8"));
      await writeFile(page, html);
      await updateSize(page, Buffer.byteLength(html));
    }),
  );
  return pages;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pages = await protectBuild(".next");
  console.log(`Strict CSP written into ${pages.length} pages:\n${pages.sort().join("\n")}`);
}
