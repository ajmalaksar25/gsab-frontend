import assert from "node:assert/strict";
import test from "node:test";

import { getAllDocs, getDoc, getDocSlugs, isValidDocSlug } from "../lib/docs.js";

test("docs slugs are discoverable and restricted to safe slugs", () => {
  const slugs = getDocSlugs();
  assert.ok(slugs.includes("introduction"));
  assert.ok(slugs.includes("realtime"));
  assert.ok(slugs.length > 0);
  assert.ok(slugs.every(isValidDocSlug));
});

test("getDoc loads frontmatter and markdown content", () => {
  const doc = getDoc("realtime");
  assert.equal(doc.slug, "realtime");
  assert.equal(doc.title, "Realtime");
  assert.match(doc.content, /#when-to-use-it/);
  assert.doesNotMatch(doc.content, /\r/, "Windows line endings would leak into the search index");
  assert.equal(typeof doc.order, "number");
});

test("getDoc rejects traversal, malformed slugs, and unknown docs", () => {
  for (const slug of ["../package", "..%2fpackage", "introduction/extra", "Introduction", "", "missing-doc"]) {
    assert.throws(() => getDoc(slug), /Unknown doc/);
  }
});

test("docs headings never skip a level", () => {
  for (const { slug } of getAllDocs()) {
    let last = 0;
    for (const [line, hashes] of getDoc(slug).content.replace(/```[\s\S]*?```/g, "").matchAll(/^(#+) .*/gm)) {
      assert.ok(hashes.length <= last + 1, `${slug}: "${line}" follows a level ${last} heading`);
      last = hashes.length;
    }
  }
});
