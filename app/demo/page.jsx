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

<span class="tok-key">import</span> { connect } <span class="tok-key">from</span> "gsab-js";
<span class="tok-key">import</span> { useSheet } <span class="tok-key">from</span> "gsab-js/react";
<span class="tok-key">import</span> { DEMO_SHEET_ID } <span class="tok-key">from</span> "../lib/demo-shared";

<span class="tok-key">const</span> db = <span class="tok-fn">connect</span>(DEMO_SHEET_ID).<span class="tok-fn">sheet</span>();

<span class="tok-key">export</span> <span class="tok-key">default</span> <span class="tok-key">function</span> <span class="tok-fn">TeamDirectory</span>() {
  <span class="tok-key">const</span> { rows, loading, error } = <span class="tok-fn">useSheet</span>(db, { key: "id", interval: 2500 });
  <span class="tok-key">if</span> (loading) <span class="tok-key">return</span> &lt;p&gt;Loading…&lt;/p&gt;;
  <span class="tok-key">if</span> (error) <span class="tok-key">return</span> &lt;p&gt;{error.message}&lt;/p&gt;;
  <span class="tok-key">return</span> &lt;ul&gt;{rows.<span class="tok-fn">map</span>(row =&gt; &lt;li key={row.id}&gt;{row.name}&lt;/li&gt;)}&lt;/ul&gt;;
}`;

const serverCode = `<span class="tok-key">import</span> { MAX_ROWS, teamDb } <span class="tok-key">from</span> "./demo.js";

<span class="tok-key">export</span> <span class="tok-key">async</span> <span class="tok-key">function</span> <span class="tok-fn">insertPerson</span>(fields) {
  <span class="tok-key">const</span> db = <span class="tok-key">await</span> <span class="tok-fn">teamDb</span>();
  <span class="tok-key">const</span> rows = <span class="tok-key">await</span> db.<span class="tok-fn">read</span>();
  <span class="tok-key">if</span> (rows.length &gt;= MAX_ROWS) <span class="tok-key">throw</span> <span class="tok-key">new</span> Error("Demo is full.");
  <span class="tok-key">const</span> id = rows.<span class="tok-fn">reduce</span>((max, row) =&gt; Math.<span class="tok-fn">max</span>(max, Number(row.id) || 0), 0) + 1;
  <span class="tok-key">const</span> row = { id, ...fields };
  <span class="tok-key">await</span> db.<span class="tok-fn">insert</span>(row);
  <span class="tok-key">return</span> row;
}`;

const pyCode = `<span class="tok-com"># the same sheet, from Python (pip install gsab)</span>
<span class="tok-com"># to write, make a copy of it and run once: gsab open "&lt;your copy's link&gt;"</span>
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
    db = <span class="tok-fn">SheetManager</span>(SheetConnection(), schema, sheet_id="&lt;your copy's link&gt;")
    rows = <span class="tok-key">await</span> db.<span class="tok-fn">read</span>()
    next_id = <span class="tok-fn">max</span>((row["id"] <span class="tok-key">for</span> row <span class="tok-key">in</span> rows), default=0) + 1
    <span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({"id": next_id, "name": "You", "email": "you@example.com"})
    <span class="tok-mut">print</span>(<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({"status": "active"}))

asyncio.<span class="tok-fn">run</span>(main())`;

export const metadata = pageMeta({
  title: "Try a live Google Sheets demo and query playground",
  description:
    "Try a live team directory backed by a public Google Sheet, or paste any public sheet URL to run read() and SQL-style queries in your browser.",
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
                    <div className="code-file">
                      <p>Client read in <code>components/TeamDirectory.jsx</code>, simplified</p>
                      <pre>
                        <code dangerouslySetInnerHTML={{ __html: clientCode }} />
                      </pre>
                    </div>
                    <div className="code-file">
                      <p>
                        Server insert in <code>lib/demo-api.js</code>, simplified. The POST handler
                        validates the fields first. <code>teamDb()</code> uses the team schema and{" "}
                        <code>refreshTokenAuth()</code> on the deployed site.
                      </p>
                      <pre>
                        <code dangerouslySetInnerHTML={{ __html: serverCode }} />
                      </pre>
                    </div>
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
