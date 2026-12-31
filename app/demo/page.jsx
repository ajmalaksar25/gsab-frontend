import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import TeamDirectory from "../../components/TeamDirectory";
import CodeTabs from "../../components/CodeTabs";
import CopyButton from "../../components/CopyButton";
import CopyCodeButtons from "../../components/CopyCodeButtons";
import SheetPlayground from "../../components/SheetPlayground";
import { DEMO_SHEET_URL } from "../../lib/demo-shared";
import { GITHUB_JS, JS_VERSION, NPM_JS, PYPI, SITE_URL } from "../../lib/links";

const jsCode = `<span class="tok-com">// in your browser — no auth, it's a public sheet</span>
<span class="tok-key">import</span> { connect } <span class="tok-key">from</span> "gsab-js";
<span class="tok-key">import</span> { useSheet } <span class="tok-key">from</span> "gsab-js/react";

<span class="tok-key">const</span> db = <span class="tok-fn">connect</span>("&lt;sheet url or id&gt;").<span class="tok-fn">sheet</span>();
<span class="tok-key">const</span> { rows, loading, error } = <span class="tok-fn">useSheet</span>(db, { key: "id" });

<span class="tok-com">// on the server — writes need a Google sign-in</span>
<span class="tok-key">import</span> { refreshTokenAuth } <span class="tok-key">from</span> "gsab-js/node";
<span class="tok-key">const</span> serverDb = <span class="tok-fn">connect</span>({ spreadsheetId, auth: <span class="tok-fn">refreshTokenAuth</span>() }).<span class="tok-fn">sheet</span>(schema);
<span class="tok-key">await</span> serverDb.<span class="tok-fn">insert</span>({ id: 5, name: "You", email: "you@example.com" });`;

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

const description =
  "A user-management table backed by a real, public Google Sheet — browser reads with gsab-js, writes through the Sheets API, plus a live public-sheet query playground.";

export const metadata = {
  title: "Live demo",
  description,
  alternates: { canonical: "/demo" },
  openGraph: {
    title: "Live demo — GSAB",
    description,
    url: `${SITE_URL}/demo`,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Live demo — GSAB",
    description,
  },
};

export default function Demo() {
  return (
    <>
      <SiteHeader />
      <main className="sheet" id="main-content">
        <header className="row top" data-fx='connect("<sheet url or id>").sheet()'>
          <h1>A team directory, running on a spreadsheet</h1>
          <p>
            Your browser reads this{" "}
            <a href={DEMO_SHEET_URL} target="_blank" rel="noreferrer">
              public Google Sheet
            </a>{" "}
            with <code>gsab-js</code>, no auth or API key. Polling picks up edits here or in the
            sheet within a few seconds. Writes use <code>gsab-js</code> on this site&apos;s Node
            server. Shared demo: 30-row cap, rate-limited. Anyone can reset it.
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
                  <pre key="js">
                    <code dangerouslySetInnerHTML={{ __html: jsCode }} />
                  </pre>,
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
