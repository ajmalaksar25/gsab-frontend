import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import GithubSlugger from "github-slugger";

import { extractHeadings, getDoc, getDocSlugs, markdownToPlainText } from "../lib/docs.js";
import { GITHUB_JS, JS_VERSION, NPM_JS, PY_VERSION, PYPI, SITE_URL } from "../lib/links.js";

const ROOT = process.cwd();

function buildDocs() {
  execFileSync(process.execPath, ["scripts/build-docs-artifacts.mjs"], { cwd: ROOT, encoding: "utf8" });
}

test("docs artifacts include a fresh search index and cover Python extras plus gsab-js", () => {
  const stale = path.join(ROOT, "public", "docs", "stale-test-file.tmp");
  fs.writeFileSync(stale, "stale");
  buildDocs();

  assert.equal(fs.existsSync(stale), false, "generated docs directory is cleaned before writing");

  const index = JSON.parse(fs.readFileSync(path.join(ROOT, "public", "docs", "search-index.json"), "utf8"));
  assert.equal(index.length, getDocSlugs().length);
  const intro = index.find((item) => item.slug === "introduction");
  assert.ok(intro);
  assert.equal(intro.title, "Introduction");
  assert.equal(typeof intro.description, "string");
  assert.ok(Array.isArray(intro.headings));
  assert.ok(intro.headings.some((h) => h.text === "Quickstart" && h.id === "quickstart"));
  assert.ok(intro.excerpt.length > 80);
  assert.ok(!intro.excerpt.includes("```"));
  const cliEntry = index.find((item) => item.slug === "cli");
  assert.ok(cliEntry.searchable.includes("gsab auth logout"), "search index includes documented CLI commands");

  const js = index.find((item) => item.slug === "javascript");
  assert.ok(js.headings.find((heading) => heading.id === "react").examples.usesheet > 0);

  const llms = fs.readFileSync(path.join(ROOT, "public", "llms.txt"), "utf8");
  for (const required of [
    'pip install "gsab[mcp]"',
    'pip install "gsab[tui]"',
    "npm install gsab-js",
    NPM_JS,
    GITHUB_JS,
    PYPI,
    `${SITE_URL}/docs/introduction.md`,
    PY_VERSION,
    JS_VERSION,
  ]) {
    assert.ok(llms.includes(required), `llms.txt includes ${required}`);
  }
});

test("heading extraction matches github-slugger ids used by rehype-slug", () => {
  const markdown = [
    "# Page title",
    "",
    "## `watch()` API",
    "",
    "```python",
    "## not a real heading",
    "```",
    "",
    "## Keys & uniqueness",
    "",
    "## Repeat",
    "## Repeat",
  ].join("\n");

  const headings = extractHeadings(markdown, { minDepth: 2, maxDepth: 3 });
  assert.deepEqual(
    headings.map((h) => h.text),
    ["watch() API", "Keys & uniqueness", "Repeat", "Repeat"],
  );

  const slugger = new GithubSlugger();
  assert.deepEqual(
    headings.map((h) => h.id),
    ["watch() API", "Keys & uniqueness", "Repeat", "Repeat"].map((text) => slugger.slug(text)),
  );

  const schemas = extractHeadings(getDoc("schemas").content, { minDepth: 2, maxDepth: 3 });
  assert.ok(schemas.some((h) => h.id === "keys--uniqueness"));
});

test("plain-text extraction removes code fences and markdown formatting", () => {
  const text = markdownToPlainText("# Title\n\nSome **bold** [link](/docs/x) and `code`.\n\n```js\nconst noise = true;\n```");
  assert.equal(text, "Title Some bold link and code.");
});

test("canonical links and versions are centralized in the app/build sources", () => {
  const files = [
    "app/page.jsx",
    "app/demo/page.jsx",
    "app/docs/[slug]/page.jsx",
    "app/layout.jsx",
    "app/opengraph-image.jsx",
    "components/CopyPageButton.jsx",
    "scripts/build-docs-artifacts.mjs",
  ];
  const duplicated = [
    "https://gsab.ajmalaksar.com",
    "https://pypi.org/project/gsab/",
    "https://www.npmjs.com/package/gsab-js",
    "https://github.com/ajmalaksar25/gsab-js",
    PY_VERSION,
    JS_VERSION,
  ];

  for (const file of files) {
    const source = fs.readFileSync(path.join(ROOT, file), "utf8");
    for (const literal of duplicated) {
      assert.equal(source.includes(literal), false, `${file} duplicates ${literal}`);
    }
  }
});

test("docs are synchronized to gsab 0.10.0 and gsab-js 0.2.0 surfaces", () => {
  const cli = getDoc("cli").content;
  assert.match(cli, /gsab mcp \[--read-only\]/);
  assert.match(cli, /gsab tui \[--policy/);
  assert.match(cli, /pip install "gsab\[mcp\]"/);
  assert.match(cli, /pip install "gsab\[tui\]"/);

  const install = getDoc("install").content;
  assert.match(install, /pip install "gsab\[mcp\]"/);
  assert.match(install, /pip install "gsab\[tui\]"/);
  assert.match(install, /npm install gsab-js/);

  const errors = getDoc("errors").content;
  assert.match(errors, /\| `EncryptionError` \|/);
  assert.match(errors, /\| `PolicyError` \|/);
});

test("docs load the current gsab-js from the CDN", () => {
  for (const slug of getDocSlugs()) {
    for (const [, version] of getDoc(slug).content.matchAll(/npm\/gsab-js@([\d.]+)\//g)) assert.equal(version, JS_VERSION, slug);
  }
});

test("authenticated gsab-js examples import node-only auth helpers from gsab-js/node", () => {
  const badRootImport = /import\s+\{[^}]*(?:loopbackAuth|refreshTokenAuth)[^}]*\}\s+from\s+["']gsab-js["']/;
  for (const slug of getDocSlugs()) {
    const content = getDoc(slug).content;
    assert.equal(badRootImport.test(content), false, `${slug} imports node-only auth from the browser entrypoint`);
  }

  const playground = fs.readFileSync(path.join(ROOT, "components", "SheetPlayground.jsx"), "utf8");
  assert.equal(playground.includes("/api/demo"), false, "public-sheet playground does not call the demo backend");
});
