import Link from "next/link";

import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import CellArt from "../components/CellArt";
import TurnSheet from "../components/TurnSheet";
import CodeTabs from "../components/CodeTabs";
import CopyCodeButtons from "../components/CopyCodeButtons";
import InstallSwitcher from "../components/InstallSwitcher";
import { ROADMAP } from "../lib/links";

export const metadata = {
  alternates: { canonical: "/" },
};

const WIDE = [
  { text: "A FREE", x: 2, y: 2, by: "code" },
  { text: "DATABASE", x: 18, y: 11, by: "code" },
  { text: "YOU CAN EDIT.", x: 2, y: 20, by: "people" },
];

const TALL = [
  { text: "A FREE", x: 2, y: 2, by: "code" },
  { text: "DATABASE", x: 2, y: 11, by: "code" },
  { text: "YOU", x: 32, y: 20, by: "people" },
  { text: "CAN EDIT.", x: 2, y: 29, by: "people" },
];

const WIDE_PARK = { code: { x: 60, y: 7 }, people: { x: 7, y: 14 } };
const TALL_PARK = { code: { x: 38, y: 5 }, people: { x: 9, y: 23 } };

const POINTS = [
  ["Catch bad data", "GSAB checks what you write against the rules you set, including unique IDs.", "/docs/schemas", 'Field("id", FieldType.INTEGER, primary_key=True)'],
  ["Filter and total rows", "Google filters, sorts and totals the sheet for you, then sends back only the answer.", "/docs/querying", 'await db.query("SELECT D, COUNT(A) GROUP BY D")'],
  ["Share only chosen sheets", "Sign in once in the browser. By default, GSAB reaches only the sheets it makes and the ones you pick.", "/docs/authentication", "gsab auth login"],
  ["Show live sheet data", "Show a public sheet in React and keep your page updated with no login.", "/docs/javascript", 'const { rows } = useSheet(db, { key: "id" })'],
  ["Connect your AI tools", "Let Claude, Codex or Cursor read and update the same sheet through MCP.", "/ai-agents", "gsab mcp"],
  ["Hide sensitive fields", "Lock marked fields before they reach Google. Python and JavaScript share the same key.", "/docs/encryption", 'Field("secret", FieldType.STRING, encrypted=True)'],
];

const pythonCodeHtml = `<span class="tok-key">import</span> asyncio
<span class="tok-key">from</span> gsab <span class="tok-key">import</span> (
    Field, FieldType, Schema, SheetConnection, SheetManager
)

team = <span class="tok-fn">Schema</span>("team", [
    <span class="tok-fn">Field</span>("id", FieldType.INTEGER, primary_key=<span class="tok-key">True</span>),
    <span class="tok-fn">Field</span>("name", FieldType.STRING),
    <span class="tok-fn">Field</span>("role", FieldType.STRING, default="member"),
    <span class="tok-fn">Field</span>("status", FieldType.STRING, default="active"),
])

<span class="tok-key">async def</span> <span class="tok-fn">main</span>():
    db = <span class="tok-fn">SheetManager</span>(<span class="tok-fn">SheetConnection</span>(), team)
    <span class="tok-key">await</span> db.<span class="tok-fn">create_sheet</span>("Team Directory")
    <span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({"id": 1, "name": "Ada Lovelace", "role": "admin"})
    <span class="tok-fn">print</span>(<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({"role": "admin"}))

asyncio.<span class="tok-fn">run</span>(<span class="tok-fn">main</span>())`;

const jsCodeHtml = `<span class="tok-key">import</span> { connect, defineSchema } <span class="tok-key">from</span> "gsab-js";
<span class="tok-key">import</span> { loopbackAuth } <span class="tok-key">from</span> "gsab-js/node";

<span class="tok-key">const</span> team = <span class="tok-fn">defineSchema</span>({ name: "team", fields: {
  id: { type: "integer", primaryKey: <span class="tok-key">true</span> },
  name: { type: "string" },
  role: { type: "string", default: "member" },
  status: { type: "string", default: "active" },
} });

<span class="tok-key">const</span> db = <span class="tok-fn">connect</span>({ auth: <span class="tok-key">await</span> <span class="tok-fn">loopbackAuth</span>() }).<span class="tok-fn">sheet</span>(team);
<span class="tok-key">await</span> db.<span class="tok-fn">createSheet</span>("Team Directory");
<span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({ id: 1, name: "Ada Lovelace", role: "admin" });
<span class="tok-fn">console.log</span>(<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({ role: "admin" }));`;

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="sheet">
        <section className="row hero" data-fx="await db.bulk_insert(cells)">
          <h1>
            <span className="sr-only">A free database you can edit.</span>
            <CellArt lines={WIDE} cols={77} rows={29} className="only-wide" park={WIDE_PARK}>
              <span className="hero__hint">Click cells to fill or clear them.</span>
            </CellArt>
            <CellArt lines={TALL} cols={51} rows={38} className="only-tall" park={TALL_PARK} />
          </h1>
        </section>

        <section className="row offer" data-fx="pip install gsab">
          <p className="lead">
            GSAB stores your small app&apos;s data in Google Sheets, with no database bill and no card. Use it
            from Python, JavaScript or an AI agent, and fix any row yourself.
          </p>
          <div className="offer__go">
            <Link className="btn" href="/docs/introduction">
              Get started
            </Link>
            <Link className="btn btn--quiet" href="/demo">
              Try the live demo
            </Link>
          </div>
          <InstallSwitcher />
        </section>

        <TurnSheet>
          <h2>What people type, and what code writes</h2>
          <p>A real public Google Sheet, read by your browser with gsab-js.</p>
        </TurnSheet>

        <section className="row back" id="start" data-fx='await db.read({"role": "admin"})'>
          <h2>The code behind the sheet</h2>
          <div>
            <CopyCodeButtons>
              <CodeTabs
                tabs={[{ label: "Python" }, { label: "JavaScript" }]}
                panels={[
                  <pre key="py">
                    <code dangerouslySetInnerHTML={{ __html: pythonCodeHtml }} />
                  </pre>,
                  <pre key="js">
                    <code dangerouslySetInnerHTML={{ __html: jsCodeHtml }} />
                  </pre>,
                ]}
              />
            </CopyCodeButtons>
            <p>
              No Google account?{" "}
              <Link href="/docs/introduction#try-it-without-google">Try GSAB in Python with no sign-in</Link>.
              It keeps the sheet in memory.
            </p>
          </div>
        </section>

        <section className="points" id="features">
          <h2 className="row">What you get</h2>
          <ul>
            {POINTS.map(([name, text, href, code]) => (
              <li className="row" key={href} data-fx={code}>
                <Link href={href}>{name}</Link>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="row limits" id="cost" data-fx="LICENSE.md">
          <h2>What it costs</h2>
          <p className="lead">
            Nothing. GSAB is free and MIT licensed, with no card and no monthly bill. Google doesn&apos;t charge for
            its Sheets API either: past the limit it turns requests away instead of billing you.
          </p>
        </section>

        <section className="row limits" id="roadmap" data-fx="gsab doctor">
          <h2>When to use it</h2>
          <p className="lead">
            Prototypes, internal tools and small apps. Choose a real database when you need
            transactions, joins or heavy write traffic. The{" "}
            <a href={ROADMAP} target="_blank" rel="noreferrer">
              roadmap
            </a>{" "}
            is public.
          </p>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
