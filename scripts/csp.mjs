/**
 * Runs after `next build`. Every page is static, so its inline scripts are known:
 * this lists their hashes in a strict Content-Security-Policy, written into the
 * page itself. An injected script has no matching hash and never runs.
 */
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const PAGES_DIR = path.join(".next", "server", "app");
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

async function main() {
  const files = (await readdir(PAGES_DIR, { recursive: true })).filter((file) => file.endsWith(".html"));
  if (files.length === 0) throw new Error(`No static page found in ${PAGES_DIR}`);
  await Promise.all(
    files.map(async (file) => {
      const target = path.join(PAGES_DIR, file);
      await writeFile(target, withPolicy(await readFile(target, "utf8")));
    }),
  );
  console.log(`Strict CSP written into ${files.length} pages: ${files.sort().join(", ")}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
