import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import TeamDirectory from "../../components/TeamDirectory";
import CodeTabs from "../../components/CodeTabs";
import CopyButton from "../../components/CopyButton";
import CopyCodeButtons from "../../components/CopyCodeButtons";
import SheetPlayground from "../../components/SheetPlayground";
import { DEMO_SHEET_URL } from "../../lib/demo-shared";
import { GITHUB_JS, JS_VERSION, NPM_JS, PYPI } from "../../lib/links";
import { pageMeta } from "../../lib/page-meta";

const clientCode = `"use client";

import { connect } from "gsab-js";
import { useSheet } from "gsab-js/react";
import { DEMO_SHEET_ID } from "../lib/demo-shared";

const db = connect(DEMO_SHEET_ID).sheet();

export default function TeamDirectory() {
  const { rows, loading, error } = useSheet(db, { key: "id", interval: 2500 });
  if (loading) return <p>Loading…</p>;
  if (error) return <p>{error.message}</p>;
  return <ul>{rows.map(row => <li key={row.id}>{row.name}</li>)}</ul>;
}`;

const serverCode = `import { MAX_ROWS, teamDb } from "./demo.js";

export async function insertPerson(fields) {
  const db = await teamDb();
  const rows = await db.read();
  if (rows.length >= MAX_ROWS) throw new Error("Demo is full.");
  const id = rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
  const row = { id, ...fields };
  await db.insert(row);
  return row;
}`;

const pyCode = `<span class="tok-com"># the same sheet, from Python (pip install gsab; gsab auth login)</span>
<span class="tok-key">import</span> asyncio
<span class="tok-key">from</span> gsab <span class="tok-key">import</span> SheetConnection, SheetManager, Schema, Field, FieldType

schema = <span class="tok-fn">Schema</span>("team", [
    <span class="tok-fn">Field</span>("id", FieldType.INTEGER, primary_key=<span class="tok-key">True</span>),
    <span class="tok-fn">Field</span>("name", FieldType.STRING),
    <span class="tok-fn">Field</span>("email", FieldType.STRING),
    <span class="tok-fn">Field</span>("role", FieldType.STRING, default="member"),
    <span class="tok-fn">Field</span>("status", FieldType.STRING, default="active"),
])

<span class="tok-key">async def</span> <span class="tok-fn">main</span>():
    db = <span class="tok-fn">SheetManager</span>(SheetConnection(), schema, sheet_id="&lt;sheet id&gt;")
    <span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({"id": 5, "name": "You", "email": "you@example.com"})
    <span class="tok-mut">print</span>(<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({"status": "active"}))

asyncio.<span class="tok-fn">run</span>(main())`;

export const metadata = pageMeta({
  title: "Live demo",
  description:
    "A user-management table backed by a real, public Google Sheet — browser reads with gsab-js, writes through the Sheets API, plus a live public-sheet query playground.",
  path: "/demo",
});

export default function Demo() {
  return (
    <>
      <SiteHeader />
      <main className="sheet" id="main-content">
        <header className="row top" data-fx='connect("<sheet url or id>").sheet()'>
          <h1>A team directory, running on a spreadsheet</h1>
          <p>
            Your browser reads a real{" "}
            <a href={DEMO_SHEET_URL} target="_blank" rel="noreferrer">
              public Google Sheet
            </a>{" "}
            with no sign-in, and this site&apos;s server saves changes, both with{" "}
            <code>gsab-js</code>. Edits here or in the sheet show up in a few seconds. Everyone
            shares it. It holds up to 30 people, and anyone can reset it.
          </p>
        </header>

        <TeamDirectory />

        <SheetPlayground />

        <section className="row back" data-fx='useSheet(db, { key: "id" })'>
          <h2>What this page actually runs</h2>
          <div>
            <CopyCodeButtons>
              <CodeTabs
                tabs={[{ label: "JavaScript" }, { label: "Python" }]}
                panels={[
                  <div key="js">
                    <p>Client read in <code>components/TeamDirectory.jsx</code>, simplified</p>
                    <pre><code>{clientCode}</code></pre>
                    <p>
                      Server insert in <code>lib/demo-api.js</code>, simplified. The POST handler
                      validates the fields first. <code>teamDb()</code> uses the team schema and{" "}
                      <code>refreshTokenAuth()</code> on the deployed site.
                    </p>
                    <pre><code>{serverCode}</code></pre>
                  </div>,
                  <pre key="py">
                    <code dangerouslySetInnerHTML={{ __html: pyCode }} />
                  </pre>,
                ]}
              />
            </CopyCodeButtons>
            <p>
              Try it yourself: <code>npm install gsab-js</code> —{" "}
              <a href={NPM_JS} target="_blank" rel="noreferrer">
                npm
              </a>{" "}
              ·{" "}
              <a href={GITHUB_JS} target="_blank" rel="noreferrer">
                GitHub
              </a>
              . Early ({JS_VERSION}) and moving fast. The Python library it mirrors is{" "}
              <a href={PYPI} target="_blank" rel="noreferrer">
                on PyPI
              </a>
              .
            </p>
          </div>
        </section>

        <section className="row agent" data-fx="gsab mcp">
          <h2>Use the same sheet from your AI agent</h2>
          <p>
            Install the MCP extra, sign in once, then point any MCP client at command{" "}
            <code>gsab</code> with args <code>["mcp"]</code>.
          </p>
          <CopyButton text='pip install "gsab[mcp]" && gsab auth login' />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
