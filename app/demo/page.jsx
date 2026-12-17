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
<span class="tok-key">const</span> db = <span class="tok-fn">connect</span>({ spreadsheetId, auth: <span class="tok-fn">refreshTokenAuth</span>() }).<span class="tok-fn">sheet</span>(schema);
<span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({ id: 5, name: <span class="tok-str">"You"</span>, email: <span class="tok-str">"you@example.com"</span> });`;

const pyCode = `<span class="tok-com"># the same sheet, from Python — pip install gsab · gsab auth login</span>
<span class="tok-key">import</span> asyncio
<span class="tok-key">from</span> gsab <span class="tok-key">import</span> SheetConnection, SheetManager, Schema, Field, FieldType

schema = <span class="tok-fn">Schema</span>(<span class="tok-str">"team"</span>, [
    <span class="tok-fn">Field</span>(<span class="tok-str">"id"</span>, FieldType.INTEGER, required=<span class="tok-key">True</span>, unique=<span class="tok-key">True</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"name"</span>, FieldType.STRING, required=<span class="tok-key">True</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"email"</span>, FieldType.STRING, required=<span class="tok-key">True</span>),
])

<span class="tok-key">async def</span> <span class="tok-fn">main</span>():
    db = <span class="tok-fn">SheetManager</span>(SheetConnection(), schema)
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
      <main className="docs demo-page" id="main-content">
        <div className="wrap demo-page__wrap">
          <header className="docs__hero">
            <span className="eyebrow">Live demo · Experimental</span>
            <h1 className="display">A team directory, running on a spreadsheet</h1>
            <p>
              This table's database is a{" "}
              <a href={DEMO_SHEET_URL} target="_blank" rel="noreferrer">
                public Google Sheet
              </a>
              . Your browser reads it directly with the <code>gsab-js</code> client — no auth, no
              API key — and polls for changes, so edits made by anyone (including directly in the
              sheet) show up here within a few seconds. Writes go through this site's server using
              the same library in Node. It's a shared toy: capped at 30 rows, rate-limited, and
              can be reset by any visitor.
            </p>
          </header>

          <TeamDirectory />

          <SheetPlayground />

          <section className="doc-sec">
            <h2>What this page actually runs</h2>
            <CopyCodeButtons>
              <CodeTabs
                chrome
                tabs={[
                  { label: "JavaScript", file: "TeamDirectory.jsx" },
                  { label: "Python", file: "team_directory.py" },
                ]}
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
          </section>

          <section className="doc-sec mcp-snippet">
            <span className="eyebrow">Agent setup</span>
            <h2>Use the same sheet from your AI agent</h2>
            <p>
              Install the MCP extra, sign in once, then point any MCP client at command{" "}
              <code>gsab</code> with args <code>["mcp"]</code>.
            </p>
            <CopyButton text='pip install "gsab[mcp]" && gsab mcp' />
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
