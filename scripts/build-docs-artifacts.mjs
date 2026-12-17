// Regenerate public/docs/<slug>.md, public/docs/search-index.json, public/llms.txt and
// public/llms-full.txt from content/docs/*.md so they never drift from the rendered docs.
// Run via `npm run docs` (also wired as prebuild).

import fs from "node:fs";
import path from "node:path";

import matter from "gray-matter";

import { extractHeadings, plainTextExcerpt } from "../lib/docs.js";
import { GITHUB, GITHUB_JS, JS_VERSION, NPM_JS, PY_VERSION, PYPI, SITE_URL } from "../lib/links.js";

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, "content", "docs");
const PUB = path.join(ROOT, "public");

const docs = fs
  .readdirSync(DOCS_DIR)
  .filter((f) => f.endsWith(".md"))
  .map((f) => {
    const { data, content } = matter(fs.readFileSync(path.join(DOCS_DIR, f), "utf8"));
    const body = content.trim();
    return {
      slug: f.replace(/\.md$/, ""),
      title: data.title || f,
      order: data.order ?? 999,
      summary: data.summary || "",
      content: body,
      headings: extractHeadings(body, { minDepth: 1, maxDepth: 3 }),
      excerpt: plainTextExcerpt(body),
    };
  })
  .sort((a, b) => a.order - b.order);

// 1) per-page raw markdown at /docs/<slug>.md. This directory is generated output, so
// remove stale files before writing the current set (renamed/deleted docs must not linger).
const outDocs = path.join(PUB, "docs");
fs.mkdirSync(outDocs, { recursive: true });
for (const entry of fs.readdirSync(outDocs)) {
  const target = path.join(outDocs, entry);
  if (fs.statSync(target).isFile()) fs.unlinkSync(target);
}
for (const d of docs) fs.writeFileSync(path.join(outDocs, `${d.slug}.md`), `${d.content}\n`);

// 2) client-side docs search index: keep display excerpts short, and include a compact
// searchable text field covering commands and body text so CLI/API searches always match.
function searchableText(markdown) {
  return markdown
    .replace(/```[a-z0-9_-]*\n/gi, " ")
    .replace(/```/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const searchIndex = docs.map((d) => ({
  slug: d.slug,
  title: d.title,
  description: d.summary,
  headings: d.headings,
  excerpt: d.excerpt,
  searchable: searchableText(d.content),
}));
fs.writeFileSync(path.join(outDocs, "search-index.json"), `${JSON.stringify(searchIndex, null, 2)}\n`);

// 3) llms.txt — concise index (llmstxt.org standard), covering both supported clients
const llms = [
  "# GSAB — Google Sheets as a Backend",
  "",
  "> A database-like Python library + CLI and a JavaScript/TypeScript client for Google",
  "> Sheets: typed schemas, validation, field encryption, async CRUD, realtime watch,",
  "> server-side queries, an MCP server and an access-control TUI. Sign in once with",
  "> `gsab auth login` — no Google Cloud project required.",
  "",
  `Python ${PY_VERSION}: \`pip install gsab\` (extras: \`pip install "gsab[mcp]"\`,`,
  `\`pip install "gsab[tui]"\`, \`pip install "gsab[pandas]"\`). Python 3.9+.`,
  `JavaScript/TypeScript ${JS_VERSION}: \`npm install gsab-js\` — browser reads/queries on`,
  "public sheets, authenticated CRUD in Node, React bindings.",
  "",
  "## Docs",
  ...docs.map((d) => `- [${d.title}](${SITE_URL}/docs/${d.slug}.md): ${d.summary}`),
  "",
  "## More",
  `- [Full docs as one file](${SITE_URL}/llms-full.txt)`,
  `- [Python package on PyPI](${PYPI})`,
  `- [Python source on GitHub](${GITHUB})`,
  `- [JavaScript client on npm](${NPM_JS})`,
  `- [JavaScript source on GitHub](${GITHUB_JS})`,
  "",
].join("\n");
fs.writeFileSync(path.join(PUB, "llms.txt"), llms);

// 4) llms-full.txt — the whole documentation as one file
const fullHeader = [
  "# GSAB — Google Sheets as a Backend (complete documentation)",
  "",
  `Generated from the GSAB docs. Source: ${SITE_URL}/docs · PyPI: ${PYPI} · npm: ${NPM_JS}`,
].join("\n");
const full = [fullHeader, ...docs.map((d) => d.content)].join("\n\n---\n\n") + "\n";
fs.writeFileSync(path.join(PUB, "llms-full.txt"), full);

console.log(`docs artifacts: ${docs.length} pages + search-index.json + llms.txt + llms-full.txt`);
