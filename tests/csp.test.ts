import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { inlineScripts, policyFor, withPolicy } from "../scripts/csp.mjs";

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
