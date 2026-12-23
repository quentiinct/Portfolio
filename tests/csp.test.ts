import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { inlineScripts, policyFor, protectBuild, withPolicy } from "../scripts/csp.mjs";

const PAGE = `<html><head><script src="/a.js" async=""></script></head><body>
<script>self.__next_f=[]</script><script type="application/ld+json">{"a":1}</script><script id="x">run()</script></body></html>`;

const hash = (code: string) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`;

test("only executable inline scripts are hashed", () => {
  assert.deepEqual(inlineScripts(PAGE), ["self.__next_f=[]", "run()"]);
});

test("the policy allows those scripts and never unsafe ones", () => {
  const scriptSrc = policyFor(PAGE)
    .split("; ")
    .find((directive: string) => directive.startsWith("script-src"));
  assert.equal(scriptSrc, `script-src 'self' ${hash("self.__next_f=[]")} ${hash("run()")}`);
  assert.match(policyFor(PAGE), /^default-src 'none'/);
});

test("the policy comes first in the head, before any script", () => {
  assert.match(withPolicy(PAGE), /^<html><head><meta http-equiv="Content-Security-Policy"/);
});

test("a dollar sign in a script survives the rewrite", () => {
  const page = "<html><head></head><body><script>$RC('$&')</script></body></html>";
  assert.ok(withPolicy(page).includes("<script>$RC('$&')</script>"));
});

test("a page is never given two policies", () => {
  assert.throws(() => withPolicy(withPolicy(PAGE)), /already has a policy/);
});

async function buildWith(files: Record<string, string>) {
  const root = await mkdtemp(path.join(tmpdir(), "csp-"));
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), text);
  }
  return root;
}

test("protects every page of a plain build, and the 404 page kept for hosts", async () => {
  const root = await buildWith({
    "server/app/index.html": PAGE,
    "server/app/en.html": PAGE,
    "server/pages/404.html": PAGE,
  });
  assert.equal((await protectBuild(root)).length, 3);
  for (const file of ["server/app/index.html", "server/app/en.html", "server/pages/404.html"]) {
    assert.match(await readFile(path.join(root, file), "utf8"), /http-equiv="Content-Security-Policy"/);
  }
});

test("finds the pages where Vercel's adapter moves them, and keeps their size right", async () => {
  const root = await buildWith({
    "server/app/index.js": "",
    "output/functions/index.prerender-fallback.html": PAGE,
    "output/functions/index.prerender-config.json": JSON.stringify({ group: 1, initialMetadata: { htmlSize: PAGE.length } }),
    "output/static/404.html": PAGE,
  });
  assert.equal((await protectBuild(root)).length, 2);
  const html = await readFile(path.join(root, "output/functions/index.prerender-fallback.html"));
  const config = JSON.parse(await readFile(path.join(root, "output/functions/index.prerender-config.json"), "utf8"));
  assert.match(html.toString(), /http-equiv="Content-Security-Policy"/);
  assert.deepEqual(config, { group: 1, initialMetadata: { htmlSize: html.length } });
  assert.match(await readFile(path.join(root, "output/static/404.html"), "utf8"), /http-equiv="Content-Security-Policy"/);
});

test("stops the build when there is no page to protect", async () => {
  await assert.rejects(protectBuild(await buildWith({ "server/app/index.js": "" })), /No static page/);
});
