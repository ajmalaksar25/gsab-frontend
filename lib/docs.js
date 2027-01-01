import fs from "node:fs";
import path from "node:path";

import GithubSlugger from "github-slugger";
import matter from "gray-matter";

const DOCS_DIR = path.join(process.cwd(), "content", "docs");
const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

export function isValidDocSlug(slug) {
  return typeof slug === "string" && SLUG_RE.test(slug);
}

export function getDocSlugs() {
  return fs
    .readdirSync(DOCS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""))
    .filter(isValidDocSlug);
}

function readDoc(slug) {
  const raw = fs.readFileSync(path.join(DOCS_DIR, `${slug}.md`), "utf8").replace(/\r\n/g, "\n");
  const { data, content } = matter(raw);
  return {
    slug,
    title: data.title || slug,
    seoTitle: data.seoTitle,
    order: data.order ?? 999,
    summary: data.summary || "",
    content: content.trim(),
  };
}

export function getDoc(slug) {
  // Allowlist against the files actually present: dynamic params must never become a
  // filesystem path (for example through encoded dots or separators).
  if (!getDocSlugs().includes(slug)) throw new Error(`Unknown doc: ${slug}`);
  return readDoc(slug);
}

export function getAllDocs() {
  return getDocSlugs()
    .map(readDoc)
    .sort((a, b) => a.order - b.order);
}

export function markdownInlineText(value) {
  return String(value)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export function extractHeadings(markdown, { minDepth = 1, maxDepth = 3, includeExamples = false } = {}) {
  const slugger = new GithubSlugger();
  const headings = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLength = 0;

  for (const line of String(markdown).replace(/\r\n/g, "\n").split("\n")) {
    const fence = line.match(/^\s*(```+|~~~+)/);
    if (fence) {
      if (!inFence) {
        inFence = true;
        fenceChar = fence[1][0];
        fenceLength = fence[1].length;
      } else if (fence[1][0] === fenceChar && fence[1].length >= fenceLength) {
        inFence = false;
      }
      continue;
    }
    if (inFence) {
      if (includeExamples && headings.length) {
        // Count camelCase and snake_case identifiers in each section’s code samples.
        for (const name of line.match(/\b[a-zA-Z]\w*(?:[a-z][A-Z]|_\w)\w*\b/g) ?? []) {
          const counts = (headings.at(-1).examples ??= {});
          const key = name.toLowerCase();
          counts[key] = (counts[key] ?? 0) + 1;
        }
      }
      continue;
    }

    const match = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (!match) continue;
    const depth = match[1].length;
    if (depth < minDepth || depth > maxDepth) continue;
    const text = markdownInlineText(match[2]);
    if (!text) continue;
    headings.push({ depth, text, id: slugger.slug(text) });
  }
  return headings;
}

export function markdownToPlainText(markdown) {
  const withoutCode = String(markdown)
    .replace(/\r\n/g, "\n")
    .replace(/^\s*(```|~~~)[\s\S]*?^\s*\1\s*$/gm, " ");

  return withoutCode
    .split("\n")
    .map((line) => {
      if (/^\s*\|?\s*:?-{3,}:?/.test(line)) return " ";
      return line
        .replace(/^\s{0,3}#{1,6}\s+/, " ")
        .replace(/^\s*>\s?/, " ")
        .replace(/^\s*[-+*]\s+/, " ")
        .replace(/^\s*\d+\.\s+/, " ")
        .replace(/^\s*\|/, " ")
        .replace(/\|\s*$/, " ");
    })
    .join(" ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function plainTextExcerpt(markdown, maxLength = 260) {
  const text = markdownToPlainText(markdown);
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength + 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).trim()}…`;
}
