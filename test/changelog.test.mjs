import assert from "node:assert/strict";
import test from "node:test";

import { parseChangelog } from "../lib/changelog.js";

test("reads the Python changelog's releases and leaves out what is not released", () => {
  const [newest, older, ...rest] = parseChangelog(
    "# Changelog\r\n\r\n## [Unreleased]\r\n\r\n- Not out yet\r\n\r\n## [0.14.3] — 2027-01-01\r\n\r\nKeeps values out of errors.\r\n\r\n### Fixed\r\n- **One.**\r\n- Two\r\n  - part of two\r\n\r\n## [0.14.2] — 2026-12-31\r\n\r\n### Added\r\n- Three\r\n",
    "Python",
  );
  assert.deepEqual(newest, {
    id: "python-0.14.3",
    language: "Python",
    version: "0.14.3",
    date: "2027-01-01",
    summary: "Keeps values out of errors.",
    changes: "### Fixed\n- **One.**\n- Two\n  - part of two",
    count: 2,
  });
  assert.equal(older.summary, "");
  assert.equal(older.changes, "### Added\n- Three");
  assert.equal(rest.length, 0);
});

test("reads the JavaScript changelog, where a release can be only a list or only a sentence", () => {
  const releases = parseChangelog("## 0.6.1 — 2027-01-01\n\n- **Limit** — a - b\n\n## 0.1.0 — 2026-07-05\n\nFirst release.\n", "JavaScript");
  assert.deepEqual(
    releases.map(({ id, summary, count }) => [id, summary, count]),
    [
      ["javascript-0.6.1", "", 1],
      ["javascript-0.1.0", "First release.", 0],
    ],
  );
});
