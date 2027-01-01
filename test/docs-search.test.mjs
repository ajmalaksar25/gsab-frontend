import assert from "node:assert/strict";
import test from "node:test";

import { extractHeadings, getAllDocs } from "../lib/docs.js";
import { buildIndex, searchDocs } from "../lib/docs-search.js";
import { searchableText } from "../scripts/searchable-text.mjs";

const index = buildIndex(
  getAllDocs().map((doc) => ({
    ...doc,
    description: doc.summary,
    headings: extractHeadings(doc.content, { includeExamples: true }),
    searchable: searchableText(doc.content),
  })),
);
const paths = (query) => searchDocs(index, query).map((result) => result.href.split("#")[0]);

const FIRST_PAGE = {
  schemas: "/docs/schemas",
  "delete row": "/docs/crud",
  "delete rows": "/docs/crud",
  "remove row": "/docs/crud",
  delte: "/docs/crud",
  bulk_insert: "/docs/crud",
  upsert: "/docs/crud",
  "error 403": "/docs/errors",
  "permission denied": "/docs/errors",
  "log in": "/docs/authentication",
  "sign in": "/docs/authentication",
  "live demo": "/demo",
  demo: "/demo",
  encryption: "/docs/encryption",
};

for (const [query, expected] of Object.entries(FIRST_PAGE)) {
  test(`searching the docs for "${query}" lists ${expected} first`, () => {
    assert.equal(paths(query)[0], expected, `got ${paths(query).join(", ")}`);
  });
}

test("a result links to the matching heading", () => {
  assert.equal(searchDocs(index, "uniqueness")[0].href, "/docs/schemas#keys--uniqueness");
});

test("an empty search lists every page and nonsense lists nothing", () => {
  assert.equal(searchDocs(index, "").length, index.length);
  assert.deepEqual(searchDocs(index, "zzqqxx"), []);
});

test("exact API names link to the section that uses them in an example", () => {
  for (const [query, href] of [
    ["useSheet", "/docs/javascript#react"],
    ["usesheet", "/docs/javascript#react"],
    ["useSheet()", "/docs/javascript#react"],
    ["get_csv_url", "/docs/crud#lookups-multi-tab--batch-upsert"],
    ["GSAB_CREDENTIALS", "/docs/javascript#deploying-vercel--serverless--ci"],
  ]) {
    assert.equal(searchDocs(index, query)[0].href, href, query);
  }
});
