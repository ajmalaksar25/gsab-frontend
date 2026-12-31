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
  { text: "A DATABASE", x: 2, y: 2, by: "code" },
  { text: "YOUR WHOLE", x: 18, y: 11, by: "people" },
  { text: "TEAM CAN EDIT.", x: 2, y: 20, by: "people" },
];

const TALL = [
  { text: "A", x: 2, y: 2, by: "code" },
  { text: "DATABASE", x: 2, y: 11, by: "code" },
  { text: "YOUR", x: 26, y: 20, by: "people" },
  { text: "WHOLE", x: 2, y: 29, by: "people" },
  { text: "TEAM", x: 26, y: 38, by: "people" },
  { text: "CAN EDIT.", x: 2, y: 47, by: "people" },
];

// Where the cursors rest: on empty cells, clear of the letters.
const WIDE_PARK = { code: { x: 60, y: 7 }, people: { x: 7, y: 14 } };
const TALL_PARK = { code: { x: 11, y: 5 }, people: { x: 9, y: 41 } };

const POINTS = [
  ["Schemas", "Types, validation and primary keys, checked on every write.", "/docs/schemas", 'Field("id", FieldType.INTEGER, primary_key=True)'],
  ["Queries", "Let Google filter, sort and total the rows, and get back only the answer.", "/docs/querying", 'await db.query("SELECT D, COUNT(A) GROUP BY D")'],
  ["Sign-in", "One browser login, limited to sheets GSAB creates. No Google Cloud project to set up.", "/docs/authentication", "gsab auth login"],
  ["React", "Show a public sheet on your page and keep it up to date, with no sign-in.", "/docs/javascript", 'const { rows } = useSheet(db, { key: "id" })'],
  ["Agents", "Give Claude, Codex or Cursor the same sheet through MCP.", "/docs/mcp", "gsab mcp"],
  ["Encryption", "Mark a field in Python and it is sealed before it reaches Google.", "/docs/encryption", 'Field("secret", FieldType.STRING, encrypted=True)'],
];

const pythonCodeHtml = `<span class="tok-key">import</span> asyncio
<span class="tok-key">from</span> gsab <span class="tok-key">import</span> (
    Field, FieldType, Schema, SheetConnection, SheetManager
)

team = <span class="tok-fn">Schema</span>(<span class="tok-str">"team"</span>, [
    <span class="tok-fn">Field</span>(<span class="tok-str">"id"</span>, FieldType.INTEGER, primary_key=<span class="tok-key">True</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"name"</span>, FieldType.STRING),
    <span class="tok-fn">Field</span>(<span class="tok-str">"role"</span>, FieldType.STRING, default=<span class="tok-str">"member"</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"status"</span>, FieldType.STRING, default=<span class="tok-str">"active"</span>),
])

<span class="tok-key">async def</span> <span class="tok-fn">main</span>():
    db = <span class="tok-fn">SheetManager</span>(<span class="tok-fn">SheetConnection</span>(), team)
    <span class="tok-key">await</span> db.<span class="tok-fn">create_sheet</span>(<span class="tok-str">"Team Directory"</span>)
    <span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({<span class="tok-str">"id"</span>: 1, <span class="tok-str">"name"</span>: <span class="tok-str">"Ada Lovelace"</span>, <span class="tok-str">"role"</span>: <span class="tok-str">"admin"</span>})
    <span class="tok-fn">print</span>(<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({<span class="tok-str">"role"</span>: <span class="tok-str">"admin"</span>}))

asyncio.<span class="tok-fn">run</span>(<span class="tok-fn">main</span>())`;

const jsCodeHtml = `<span class="tok-key">import</span> { connect, defineSchema } <span class="tok-key">from</span> <span class="tok-str">"gsab-js"</span>;
<span class="tok-key">import</span> { loopbackAuth } <span class="tok-key">from</span> <span class="tok-str">"gsab-js/node"</span>;

<span class="tok-key">const</span> team = <span class="tok-fn">defineSchema</span>({ name: <span class="tok-str">"team"</span>, fields: {
  id: { type: <span class="tok-str">"integer"</span>, primaryKey: <span class="tok-key">true</span> },
  name: { type: <span class="tok-str">"string"</span> },
  role: { type: <span class="tok-str">"string"</span>, default: <span class="tok-str">"member"</span> },
  status: { type: <span class="tok-str">"string"</span>, default: <span class="tok-str">"active"</span> },
} });

<span class="tok-key">const</span> db = <span class="tok-fn">connect</span>({ auth: <span class="tok-key">await</span> <span class="tok-fn">loopbackAuth</span>() }).<span class="tok-fn">sheet</span>(team);
<span class="tok-key">await</span> db.<span class="tok-fn">createSheet</span>(<span class="tok-str">"Team Directory"</span>);
<span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({ id: 1, name: <span class="tok-str">"Ada Lovelace"</span>, role: <span class="tok-str">"admin"</span> });
<span class="tok-fn">console.log</span>(<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({ role: <span class="tok-str">"admin"</span> }));`;

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="sheet home">
        <section className="row hero" data-fx="await db.bulk_insert(cells)">
          <h1>
            <span className="sr-only">A database your whole team can edit.</span>
            <CellArt lines={WIDE} cols={77} rows={29} className="only-wide" park={WIDE_PARK}>
              <span className="hero__hint">Click cells to fill or clear them.</span>
            </CellArt>
            <CellArt lines={TALL} cols={51} rows={56} className="only-tall" park={TALL_PARK} />
          </h1>
        </section>

        <section className="row offer" data-fx="pip install gsab">
          <p className="lead">
            GSAB turns a Google Sheet into your app&apos;s backend. Your code uses Python or
            JavaScript. Everyone else opens the sheet.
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

        <section className="row limits" id="roadmap" data-fx="gsab doctor">
          <h2>When to use it</h2>
          <p className="lead">
            Prototypes, internal tools and small apps. Choose a real database when you need
            transactions, joins or heavy write traffic. GSAB is free and MIT licensed, and the{" "}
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
