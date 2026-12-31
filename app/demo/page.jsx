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
<span class="tok-key">import</span> { connect } <span class="tok-key">from</span> <span class="tok-str">"gsab-js"</span>;
<span class="tok-key">import</span> { useSheet } <span class="tok-key">from</span> <span class="tok-str">"gsab-js/react"</span>;

<span class="tok-key">const</span> db = <span class="tok-fn">connect</span>(<span class="tok-str">"&lt;sheet url or id&gt;"</span>).<span class="tok-fn">sheet</span>();
<span class="tok-key">const</span> { rows, loading, error } = <span class="tok-fn">useSheet</span>(db, { key: <span class="tok-str">"id"</span> });

<span class="tok-com">// on the server — writes need a Google sign-in</span>
<span class="tok-key">import</span> { refreshTokenAuth } <span class="tok-key">from</span> <span class="tok-str">"gsab-js/node"</span>;
<span class="tok-key">const</span> serverDb = <span class="tok-fn">connect</span>({ spreadsheetId, auth: <span class="tok-fn">refreshTokenAuth</span>() }).<span class="tok-fn">sheet</span>(schema);
<span class="tok-key">await</span> serverDb.<span class="tok-fn">insert</span>({ id: 5, name: <span class="tok-str">"You"</span>, email: <span class="tok-str">"you@example.com"</span> });`;

const pyCode = `<span class="tok-com"># the same sheet, from Python (pip install gsab; gsab auth login)</span>
<span class="tok-key">import</span> asyncio
<span class="tok-key">from</span> gsab <span class="tok-key">import</span> SheetConnection, SheetManager, Schema, Field, FieldType

schema = <span class="tok-fn">Schema</span>(<span class="tok-str">"team"</span>, [
    <span class="tok-fn">Field</span>(<span class="tok-str">"id"</span>, FieldType.INTEGER, primary_key=<span class="tok-key">True</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"name"</span>, FieldType.STRING),
    <span class="tok-fn">Field</span>(<span class="tok-str">"email"</span>, FieldType.STRING),
    <span class="tok-fn">Field</span>(<span class="tok-str">"role"</span>, FieldType.STRING, default=<span class="tok-str">"member"</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"status"</span>, FieldType.STRING, default=<span class="tok-str">"active"</span>),
])

<span class="tok-key">async def</span> <span class="tok-fn">main</span>():
    db = <span class="tok-fn">SheetManager</span>(SheetConnection(), schema, sheet_id=<span class="tok-str">"&lt;sheet id&gt;"</span>)
    <span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({<span class="tok-str">"id"</span>: 5, <span class="tok-str">"name"</span>: <span class="tok-str">"You"</span>, <span class="tok-str">"email"</span>: <span class="tok-str">"you@example.com"</span>})
    <span class="tok-mut">print</span>(<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({<span class="tok-str">"status"</span>: <span class="tok-str">"active"</span>}))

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
      <main className="sheet demo" id="main-content">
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
          <div className="back__code">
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
