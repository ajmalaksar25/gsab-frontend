"use client";

import { memo, useEffect, useRef, useState } from "react";
import { connect, parseSheetId } from "gsab-js";

import { columnLetter } from "../lib/cells";
import { DEMO_SHEET_ID, DEMO_SHEET_URL, SEED_ROWS } from "../lib/demo-shared";
import { focusIfScrolling } from "../lib/focus-if-scrolling";
import { JS_VERSION } from "../lib/links";
import { say } from "../lib/say";
import { useCopy } from "../lib/use-copy";
import { useNearViewport } from "../lib/use-pause-when-hidden";

const MAX_ROWS_SHOWN = 12;
const DEMO_LETTERS = Object.fromEntries(Object.keys(SEED_ROWS[0]).map((name, i) => [name, columnLetter(i)]));
const PLACEHOLDER_SHEET = {
  id: DEMO_SHEET_ID,
  gid: "",
  rows: SEED_ROWS,
  columnCount: Object.keys(SEED_ROWS[0]).length,
  letters: DEMO_LETTERS,
  python: makePythonSnippet(DEMO_SHEET_ID, Object.keys(SEED_ROWS[0]), SEED_ROWS, "team"),
};
const SHARING = "Make sure sharing is set to “Anyone with the link” (viewer is enough).";

function columnsFromRows(rows) {
  const cols = new Set();
  for (const row of rows) {
    for (const key of Object.keys(row)) cols.add(key);
  }
  return [...cols];
}

function normalizeSheetInput(value) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("Paste a public Google Sheet URL or spreadsheet id first.");
  const id = parseSheetId(trimmed);
  if (!/^[a-zA-Z0-9_-]{20,}$/.test(id)) {
    throw new Error("That does not look like a Google Sheets URL or id. Paste the full share link.");
  }
  return { id, gid: trimmed.match(/[?#&]gid=(\d+)/)?.[1] ?? "" };
}

function sheetUrl(id, gid = "") {
  return `https://docs.google.com/spreadsheets/d/${id}/edit${gid ? `#gid=${gid}` : ""}`;
}

async function fetchPublicGviz(id, sql, gid = "") {
  let url = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tq=${encodeURIComponent(sql)}&tqx=out:json&headers=1`;
  if (gid) url += `&gid=${encodeURIComponent(gid)}`;
  const resp = await fetch(url).catch(() => {
    throw new Error(`Google did not send it. ${SHARING}`);
  });
  if (!resp.ok) {
    const busy = resp.status === 429 || resp.status >= 500;
    throw new Error(`Google returned HTTP ${resp.status}. ${busy ? "Try again in a minute." : SHARING}`);
  }
  const text = await resp.text();
  if (text.trimStart().startsWith("<")) {
    throw new Error(`Google asked for a sign-in. ${SHARING}`);
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end < start) throw new Error("Unexpected response from Google Sheets.");
  const payload = JSON.parse(text.slice(start, end + 1));
  if (payload.status === "error") {
    const err = payload.errors?.[0] ?? {};
    throw new Error(err.detailed_message || err.message || "Query rejected by Google.");
  }
  const table = payload.table ?? {};
  const labels = (table.cols ?? []).map((c) => c.label);
  const cols = (table.cols ?? [])
    .map((c, i) => ({ id: c.id || columnLetter(i), label: c.label }))
    .filter((c) => c.label);
  const rows = (table.rows ?? []).map((r) => {
    const row = {};
    labels.forEach((label, i) => {
      if (label) row[label] = r.c?.[i]?.v ?? null;
    });
    return row;
  });
  return { rows, cols };
}

function formatCell(value) {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function inferType(values) {
  const present = values.filter((v) => v !== null && v !== undefined && v !== "");
  if (!present.length) return "string";
  if (present.every((v) => typeof v === "boolean")) return "boolean";
  if (present.every((v) => typeof v === "number" && Number.isInteger(v))) return "integer";
  if (present.every((v) => typeof v === "number")) return "float";
  return "string";
}

function makePythonSnippet(id, columns, rows, tabName) {
  const fields = columns.slice(0, 8).map((name) => {
    const type = inferType(rows.map((row) => row[name]));
    return `    Field(${JSON.stringify(name)}, FieldType.${type.toUpperCase()}),`;
  });
  return `# pip install gsab
# For an existing sheet you did not create with GSAB, run: gsab auth login --full
import asyncio
from gsab import SheetConnection, SheetManager, Schema, Field, FieldType

# Change this if your worksheet tab has a different name.
schema = Schema(${JSON.stringify(tabName)}, [
${fields.join("\n") || "    # add fields matching your header row"}
])

async def main():
    db = SheetManager(SheetConnection(), schema)
    db.sheet_id = ${JSON.stringify(id)}
    rows = await db.read()
    print(rows[:10])

asyncio.run(main())
`;
}

function makeJsSnippet(id, query, gid = "") {
  return `<!doctype html>
<html lang="en">
  <meta charset="utf-8">
  <title>Sheet query</title>
  <!-- Save as index.html, run python -m http.server 3030 and open http://localhost:3030 -->
  <pre id="result"></pre>
  <script type="module">
    import { connect } from "https://cdn.jsdelivr.net/npm/gsab-js@${JS_VERSION}/dist/index.js";

    // In Node, install gsab-js and import { connect } from "gsab-js" in a .mjs file.
    const db = connect(${JSON.stringify(sheetUrl(id, gid))}).sheet();
    const rows = await db.read();
    const result = await db.query(${JSON.stringify(query || "SELECT * LIMIT 10").replaceAll("<", "\\u003c")});
    console.log({ rows, result });
    if (typeof document !== "undefined") {
      document.querySelector("#result").textContent = JSON.stringify({ rows, result }, null, 2);
    }
  </script>
</html>
`;
}

function CopySnippetButton({ text }) {
  const [copied, copy] = useCopy(text);
  return (
    <button type="button" className="snippet-copy" onClick={copy}>
      {copied || "Copy"}
    </button>
  );
}

function Snippet({ title, children }) {
  return (
    <figure className="snippet">
      <figcaption>
        <span>{title}</span>
        <CopySnippetButton text={children} />
      </figcaption>
      <pre ref={focusIfScrolling}>
        <code>{children}</code>
      </pre>
    </figure>
  );
}

const ResultTable = memo(function ResultTable({ rows, letters, empty, first = MAX_ROWS_SHOWN }) {
  const [more, setMore] = useState(false);
  if (!rows.length) return <p className="playground__empty">{empty}</p>;
  const columns = columnsFromRows(rows);
  const foldable = rows.length > first + 1;
  const shown = rows.slice(0, foldable && !more ? first : MAX_ROWS_SHOWN);
  return (
    <>
      <div className="playground__tablewrap" ref={focusIfScrolling}>
        <table className="playground__table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>
                  {letters[column] && <code>{letters[column]}</code>}
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, index) => (
              <tr key={index}>
                {columns.map((column) => (
                  <td key={column}>{formatCell(row[column])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(foldable || rows.length > shown.length) && (
        <p className="playground__note">
          Showing {shown.length} of {rows.length} rows.{" "}
          {foldable && first < MAX_ROWS_SHOWN && (
            <button type="button" className="plain" aria-expanded={more} onClick={() => setMore(!more)}>
              {more ? "Show fewer" : "Show more"}
            </button>
          )}
        </p>
      )}
    </>
  );
});

export default function SheetPlayground() {
  const [input, setInput] = useState(DEMO_SHEET_URL);
  const [sheet, setSheet] = useState(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("SELECT A, B, C, D LIMIT 10");
  const [queryRows, setQueryRows] = useState(null);
  const [queryStatus, setQueryStatus] = useState("idle");
  const [queryError, setQueryError] = useState("");
  const requestSeq = useRef(0);
  const [requested, setRequested] = useState(null);
  const querySeq = useRef(0);
  const section = useRef(null);
  const urlField = useRef(null);
  const openLink = useRef(null);
  const near = useNearViewport(section);

  async function loadSheet(value) {
    const seq = ++requestSeq.current;
    setRequested(value);
    querySeq.current += 1;
    setStatus("loading");
    setError("");
    setQueryRows(null);
    setQueryStatus("idle");
    setQueryError("");
    try {
      const { id, gid } = normalizeSheetInput(value);
      // gsab-js read() drops blank header columns, and query() needs the real column letters.
      const { rows, cols } = await fetchPublicGviz(id, "SELECT *", gid);
      if (seq !== requestSeq.current) return;
      setSheet({
        id,
        gid,
        rows,
        read: seq,
        columnCount: cols.length,
        letters: Object.fromEntries(cols.map((c) => [c.label, c.id])),
        python: makePythonSnippet(id, cols.map((c) => c.label), rows, id === DEMO_SHEET_ID ? "team" : "Sheet1"),
      });
      const selected = cols.slice(0, 4).map((c) => c.id).join(", ");
      setQuery(selected ? `SELECT ${selected} LIMIT 10` : "SELECT * LIMIT 10");
      setStatus("ready");
      return `Read ${rows.length} rows.`;
    } catch (e) {
      if (seq !== requestSeq.current) return;
      if (openLink.current && openLink.current === document.activeElement) urlField.current.focus();
      setSheet(null);
      setStatus("error");
      setError(e?.message ?? "The sheet could not be read.");
    }
  }

  async function openSheet(value) {
    if (status === "loading" && value === requested) return;
    const news = await loadSheet(value);
    if (news) say(news);
  }

  async function runQuery() {
    if (queryStatus === "loading") return;
    const seq = ++querySeq.current;
    setQueryStatus("loading");
    setQueryError("");
    try {
      if (!query.trim()) throw new Error("Write a gviz query first — for example SELECT A, B LIMIT 10.");
      const result = sheet.gid
        ? (await fetchPublicGviz(sheet.id, query.trim(), sheet.gid)).rows
        : await connect(sheet.id).sheet().query(query.trim());
      if (seq !== querySeq.current) return;
      setQueryRows(result);
      setQueryStatus("ready");
      say(`The query returned ${result.length} rows.`);
    } catch (e) {
      if (seq !== querySeq.current) return;
      setQueryRows(null);
      setQueryStatus("error");
      setQueryError(e?.message ?? "The query could not be run.");
    }
  }

  useEffect(() => {
    if (near && !requestSeq.current && input === DEMO_SHEET_URL) loadSheet(DEMO_SHEET_URL);
  }, [near, input]);

  const view = sheet ?? (!error && input === DEMO_SHEET_URL ? PLACEHOLDER_SHEET : null);
  const waiting = status !== "ready";
  const reading = status === "loading" && input === requested;
  const size = view && `${view.rows.length} rows, ${view.columnCount} columns, read in your browser`;

  return (
    <section ref={section} className="playground" aria-labelledby="playground-title">
      <div className="row playground__intro" data-fx="await db.read()">
        <h2 id="playground-title">Try any public Google Sheet, live in your browser</h2>
        <p>
          Paste a sheet shared as <strong>“Anyone with the link”</strong>. <code>gsab-js</code> reads it
          straight from Google Sheets in your browser: no proxy, no API key, no sign-in.
        </p>
        <form
          className="playground__controls"
          onSubmit={(event) => {
            event.preventDefault();
            openSheet(input);
          }}
        >
          <label htmlFor="sheet-url">Public sheet URL or id</label>
          <div className="playground__inputrow">
            <input
              ref={urlField}
              id="sheet-url"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/…/edit"
              spellCheck="false"
            />
            <button type="submit" className="btn" aria-disabled={reading}>
              <span>Read sheet</span>
              {reading && <span>Reading…</span>}
            </button>
          </div>
          <div className="playground__quick">
            <button
              type="button"
              className="plain"
              onClick={() => {
                setInput(DEMO_SHEET_URL);
                openSheet(DEMO_SHEET_URL);
              }}
            >
              Use the live demo sheet
            </button>
            {view && (
              <a ref={openLink} href={sheetUrl(view.id, view.gid)} target="_blank" rel="noreferrer">
                Open this sheet ↗
              </a>
            )}
          </div>
        </form>
      </div>

      {error && (
        <div className="row problem" role="alert">
          <strong>Couldn&apos;t read that sheet.</strong> {error}
        </div>
      )}

      {view && (
        <section className="row result" aria-labelledby="playground-read-title" data-fx="await db.read()" aria-busy={waiting}>
          <div className="result__head">
            <h3 id="playground-read-title">read()</h3>
            <p className="reserve" data-reserve={size}>
              <span>{waiting ? "Reading…" : size}</span>
            </p>
          </div>
          <div className="result__body" inert={waiting}>
            <ResultTable
              key={view.read}
              rows={view.rows}
              letters={view.letters}
              first={SEED_ROWS.length}
              empty="The sheet read successfully, but it has no data rows."
            />
          </div>
        </section>
      )}

      {view && (
        <>
          <section className="row result" inert={waiting} aria-labelledby="playground-query-title" data-fx={`await db.query(${JSON.stringify(query)})`}>
            <div className="result__head">
              <h3 id="playground-query-title">query()</h3>
              <p>Google Visualization SQL, run by Google</p>
            </div>
            <div className="result__body">
              <label htmlFor="gviz-query">Query</label>
              <textarea
                id="gviz-query"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                rows={3}
                spellCheck="false"
              />
              <div className="playground__quick">
                <button type="button" className="btn" onClick={runQuery} aria-disabled={queryStatus === "loading"}>
                  {queryStatus === "loading" ? "Querying…" : "Run query()"}
                </button>
                <button type="button" className="plain" onClick={() => setQuery("SELECT * LIMIT 10")}>
                  Reset SQL
                </button>
              </div>
              {queryError && (
                <div className="problem" role="alert">
                  <strong>Query failed.</strong> {queryError}
                </div>
              )}
              {queryStatus === "ready" && queryRows && (
                <ResultTable rows={queryRows} letters={view.letters} empty="The query ran, but returned no rows." />
              )}
              {queryStatus === "idle" && <p className="playground__empty">Run the query to see rows here.</p>}
            </div>
          </section>

          <section className="row take" inert={waiting} aria-labelledby="take-title">
            <h3 id="take-title">Take it with you</h3>
            <p>
              Starter snippets prefilled with this sheet id. The JS one reads public sheets as-is;
              Python needs a signed-in user who can access the sheet.
            </p>
            <div className="take__code">
              <Snippet title="Browser / Node starter">{makeJsSnippet(view.id, query, view.gid)}</Snippet>
              <Snippet title="Python starter">{view.python}</Snippet>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
