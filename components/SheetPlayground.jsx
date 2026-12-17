"use client";

import { useEffect, useRef, useState } from "react";
import { connect, parseSheetId } from "gsab-js";

import { DEMO_SHEET_ID, DEMO_SHEET_URL } from "../lib/demo-shared";

const MAX_ROWS_SHOWN = 12;

function columnLetter(index) {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function columnsFromRows(rows) {
  const cols = [];
  for (const row of rows ?? []) {
    for (const key of Object.keys(row ?? {})) {
      if (!cols.includes(key)) cols.push(key);
    }
  }
  return cols;
}

function normalizeSheetInput(value) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("Paste a public Google Sheet URL or spreadsheet id first.");
  const id = parseSheetId(trimmed);
  if (!/^[a-zA-Z0-9_-]{20,}$/.test(id)) {
    throw new Error("That does not look like a Google Sheets URL or id. Paste the full share link.");
  }
  let gid = "";
  try {
    const parsed = new URL(trimmed);
    const queryGid = parsed.searchParams.get("gid");
    const hashMatch = parsed.hash.match(/(?:^|[#&])gid=(\d+)/);
    const found = queryGid ?? hashMatch?.[1] ?? "";
    if (/^\d+$/.test(found)) gid = found;
  } catch {
    // Plain spreadsheet id without URL syntax.
  }
  return { id, gid };
}

function sheetUrl(id, gid = "") {
  return `https://docs.google.com/spreadsheets/d/${id}/edit${gid ? `#gid=${gid}` : ""}`;
}

async function fetchPublicGviz(id, sql, gid = "") {
  let url = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tq=${encodeURIComponent(sql)}&tqx=out:json&headers=1`;
  if (gid) url += `&gid=${encodeURIComponent(gid)}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Google returned HTTP ${resp.status}.`);
  const text = await resp.text();
  if (text.trimStart().startsWith("<")) {
    throw new Error("Google returned a sign-in page — share the sheet as “Anyone with the link” (Viewer).");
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
  const cols = (table.cols ?? []).map((c, i) => ({
    id: c.id || columnLetter(i),
    label: c.label || "",
    labeled: Boolean(c.label),
  }));
  const labeledCols = cols.filter((c) => c.labeled);
  const rows = (table.rows ?? []).map((r) => {
    const cells = r.c ?? [];
    const row = {};
    cols.forEach((col, i) => {
      if (!col.labeled) return;
      row[col.label] = cells[i] ? (cells[i].v ?? null) : null;
    });
    return row;
  });
  return { rows, cols: labeledCols };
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

function pythonType(type) {
  return {
    string: "FieldType.STRING",
    integer: "FieldType.INTEGER",
    float: "FieldType.FLOAT",
    boolean: "FieldType.BOOLEAN",
  }[type] ?? "FieldType.STRING";
}

function makePythonSnippet(id, columns, rows, tabName) {
  const fields = columns.slice(0, 8).map((name) => {
    const type = inferType(rows.map((row) => row[name]));
    return `    Field(${JSON.stringify(name)}, ${pythonType(type)}),`;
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
  return `// npm install gsab-js — public-sheet reads need no auth or API key
import { connect } from "gsab-js";

const db = connect(${JSON.stringify(sheetUrl(id, gid))}).sheet();

const rows = await db.read();
const result = await db.query(${JSON.stringify(query || "SELECT * LIMIT 10")});

console.log(rows);
console.log(result);
`;
}

function CopySnippetButton({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`snippet-copy${copied ? " is-copied" : ""}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        } catch {
        }
      }}
    >
      {copied ? "copied" : "copy"}
    </button>
  );
}

function Snippet({ title, language, children }) {
  return (
    <figure className="snippet">
      <figcaption>
        <span>{title}</span>
        <code>{language}</code>
        <CopySnippetButton text={children} />
      </figcaption>
      <pre>
        <code>{children}</code>
      </pre>
    </figure>
  );
}

function ResultTable({ rows, empty = "No rows returned." }) {
  const columns = columnsFromRows(rows);
  if (!rows?.length) return <p className="playground__empty">{empty}</p>;
  const shown = rows.slice(0, MAX_ROWS_SHOWN);
  return (
    <>
      <div className="playground__tablewrap">
        <table className="playground__table">
          <thead>
            <tr>
              {columns.map((column, columnIndex) => (
                <th key={`${column}-${columnIndex}`}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, index) => (
              <tr key={index}>
                {columns.map((column, columnIndex) => (
                  <td key={`${column}-${columnIndex}`}>{formatCell(row[column])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > shown.length && (
        <p className="playground__note">Showing {shown.length} of {rows.length} rows.</p>
      )}
    </>
  );
}

export default function SheetPlayground() {
  const [input, setInput] = useState(DEMO_SHEET_URL);
  const [sheetId, setSheetId] = useState("");
  const [sheetGid, setSheetGid] = useState("");
  const [rows, setRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("SELECT A, B, C LIMIT 10");
  const [queryRows, setQueryRows] = useState(null);
  const [queryStatus, setQueryStatus] = useState("idle");
  const [queryError, setQueryError] = useState("");
  const requestSeq = useRef(0);
  const querySeq = useRef(0);
  const loadedOnce = useRef(false);

  async function loadSheet(value = input) {
    const seq = ++requestSeq.current;
    setStatus("loading");
    setError("");
    setQueryRows(null);
    setQueryStatus("idle");
    setQueryError("");
    try {
      const { id, gid } = normalizeSheetInput(value);
      // Fetch through Google's public gviz endpoint directly so linked ?gid/#gid tabs
      // AND physical column letters (even across blank header columns) are preserved.
      const { rows: data, cols } = await fetchPublicGviz(id, "SELECT *", gid);
      if (seq !== requestSeq.current) return;
      const columnMeta = cols.length
        ? cols
        : columnsFromRows(data).map((label, i) => ({ id: columnLetter(i), label }));
      setSheetId(id);
      setSheetGid(gid);
      setRows(data);
      setColumns(columnMeta);
      const selected = columnMeta.slice(0, Math.min(4, columnMeta.length)).map((c) => c.id).join(", ");
      setQuery(selected ? `SELECT ${selected} LIMIT 10` : "SELECT * LIMIT 10");
      setStatus("ready");
    } catch (e) {
      if (seq !== requestSeq.current) return;
      setRows([]);
      setColumns([]);
      setSheetId("");
      setSheetGid("");
      setStatus("error");
      setError(e?.message ?? "The sheet could not be read.");
    }
  }

  async function runQuery() {
    const seq = ++querySeq.current;
    setQueryStatus("loading");
    setQueryError("");
    try {
      if (!sheetId) throw new Error("Load a public sheet first before running a query.");
      if (!query.trim()) throw new Error("Write a gviz query first — for example SELECT A, B LIMIT 10.");
      const result = sheetGid
        ? (await fetchPublicGviz(sheetId, query.trim(), sheetGid)).rows
        : await connect(sheetId).sheet().query(query.trim());
      if (seq !== querySeq.current) return;
      setQueryRows(result);
      setQueryStatus("ready");
    } catch (e) {
      if (seq !== querySeq.current) return;
      setQueryRows(null);
      setQueryStatus("error");
      setQueryError(e?.message ?? "The query could not be run.");
    }
  }

  useEffect(() => {
    if (loadedOnce.current) return;
    loadedOnce.current = true;
    loadSheet(DEMO_SHEET_URL);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columnNames = columns.map((c) => c.label);
  const pythonSnippet = sheetId
    ? makePythonSnippet(sheetId, columnNames, rows, sheetId === DEMO_SHEET_ID ? "team" : "Sheet1")
    : "";
  const jsSnippet = sheetId ? makeJsSnippet(sheetId, query, sheetGid) : "";

  return (
    <section className="playground" aria-labelledby="playground-title">
      <div className="playground__intro">
        <span className="eyebrow">Zero backend</span>
        <h2 id="playground-title">Try any public Google Sheet, live in your browser</h2>
        <p>
          Paste a sheet shared as <strong>“Anyone with the link”</strong>. <code>gsab-js</code> reads it
          through Google&apos;s gviz endpoint directly from this page — no proxy, no API key, no sign-in.
        </p>
      </div>

      <form
        className="playground__controls"
        onSubmit={(event) => {
          event.preventDefault();
          loadSheet();
        }}
      >
        <label htmlFor="sheet-url">Public sheet URL or id</label>
        <div className="playground__inputrow">
          <input
            id="sheet-url"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/…/edit"
            spellCheck="false"
          />
          <button type="submit" className="btn btn--primary" disabled={status === "loading"}>
            {status === "loading" ? "Reading…" : "Read sheet"}
          </button>
        </div>
        <div className="playground__quick">
          <button type="button" onClick={() => {
            setInput(DEMO_SHEET_URL);
            loadSheet(DEMO_SHEET_URL);
          }}>
            use the live demo sheet
          </button>
          {sheetId && (
            <a href={sheetUrl(sheetId, sheetGid)} target="_blank" rel="noreferrer">
              open this sheet ↗
            </a>
          )}
        </div>
      </form>

      {error && (
        <div className="playground__error" role="alert">
          <strong>Couldn&apos;t read that sheet.</strong> {error} Make sure sharing is set to
          “Anyone with the link” (viewer is enough).
        </div>
      )}

      {status === "ready" && (
        <div className="playground__grid">
          <section className="playground__panel" aria-labelledby="playground-read-title">
            <div className="playground__panelhead">
              <div>
                <h3 id="playground-read-title">read()</h3>
                <p>{rows.length} rows · {columns.length} columns</p>
              </div>
              <span className="playground__badge">browser-side</span>
            </div>
            {columns.length > 0 && (
              <div className="playground__letters" aria-label="Column letter mapping">
                {columns.map((column, i) => (
                  <span key={`${column.id}-${column.label}-${i}`}><code>{column.id}</code> {column.label}</span>
                ))}
              </div>
            )}
            <ResultTable rows={rows} empty="The sheet read successfully, but it has no data rows." />
          </section>

          <section className="playground__panel" aria-labelledby="playground-query-title">
            <div className="playground__panelhead">
              <div>
                <h3 id="playground-query-title">query()</h3>
                <p>Google Visualization SQL, server-side</p>
              </div>
              <span className="playground__badge">gviz</span>
            </div>
            <label className="playground__querylabel" htmlFor="gviz-query">Query</label>
            <textarea
              id="gviz-query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              rows={4}
              spellCheck="false"
            />
            <div className="playground__queryactions">
              <button type="button" className="btn btn--primary" onClick={runQuery} disabled={queryStatus === "loading"}>
                {queryStatus === "loading" ? "Querying…" : "Run query()"}
              </button>
              <button type="button" className="playground__ghost" onClick={() => setQuery("SELECT * LIMIT 10")}>
                reset SQL
              </button>
            </div>
            {queryError && (
              <div className="playground__error" role="alert">
                <strong>Query failed.</strong> {queryError}
              </div>
            )}
            {queryStatus === "ready" && queryRows && <ResultTable rows={queryRows} empty="The query ran, but returned no rows." />}
            {queryStatus === "idle" && <p className="playground__empty">Run the query to see rows here.</p>}
          </section>
        </div>
      )}

      {status === "ready" && (
        <div className="playground__snippets">
          <div className="playground__snippetshead">
            <h3>Take it with you</h3>
            <p>Starter snippets prefilled with this sheet id. The JS one reads public sheets as-is; Python needs a signed-in user who can access the sheet.</p>
          </div>
          <div className="playground__snippetgrid">
            <Snippet title="Browser / Node starter" language="js">{jsSnippet}</Snippet>
            <Snippet title="Python starter" language="py">{pythonSnippet}</Snippet>
          </div>
        </div>
      )}
    </section>
  );
}
