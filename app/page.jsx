import Link from "next/link";

import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import HeroSheet from "../components/HeroSheet";
import CodeTabs from "../components/CodeTabs";
import CopyCodeButtons from "../components/CopyCodeButtons";
import InstallSwitcher from "../components/InstallSwitcher";
import { ROADMAP } from "../lib/links";

export const metadata = {
  alternates: { canonical: "/" },
};

const POINTS = [
  ["Schemas.", "Types, validation and primary keys, checked on every write.", "/docs/schemas"],
  ["Queries.", "Let Google filter, sort and total the rows, and get back only the answer.", "/docs/querying"],
  ["Sign-in.", "One browser login. No Google Cloud project to set up.", "/docs/authentication"],
  ["React.", "Show a public sheet on your page and keep it up to date, with no sign-in.", "/docs/javascript"],
  ["Agents.", "Give Claude, Codex or Cursor the same sheet through MCP.", "/docs/mcp"],
  ["Encryption.", "Mark a field in Python and it is sealed before it reaches Google.", "/docs/encryption"],
];

const pythonCodeHtml = `<span class="tok-key">from</span> gsab <span class="tok-key">import</span> (
    Field, FieldType, Schema, SheetConnection, SheetManager
)

team = <span class="tok-fn">Schema</span>(<span class="tok-str">"team"</span>, [
    <span class="tok-fn">Field</span>(<span class="tok-str">"id"</span>, FieldType.INTEGER, primary_key=<span class="tok-key">True</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"name"</span>, FieldType.STRING),
    <span class="tok-fn">Field</span>(<span class="tok-str">"role"</span>, FieldType.STRING, default=<span class="tok-str">"member"</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"status"</span>, FieldType.STRING, default=<span class="tok-str">"active"</span>),
])

db = <span class="tok-fn">SheetManager</span>(<span class="tok-fn">SheetConnection</span>(), team)
<span class="tok-key">await</span> db.<span class="tok-fn">create_sheet</span>(<span class="tok-str">"Team Directory"</span>)
<span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({<span class="tok-str">"id"</span>: 1, <span class="tok-str">"name"</span>: <span class="tok-str">"Ada Lovelace"</span>, <span class="tok-str">"role"</span>: <span class="tok-str">"admin"</span>})
<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({<span class="tok-str">"role"</span>: <span class="tok-str">"admin"</span>})`;

const jsCodeHtml = `<span class="tok-key">import</span> { connect } <span class="tok-key">from</span> <span class="tok-str">"gsab-js"</span>;
<span class="tok-key">import</span> { loopbackAuth } <span class="tok-key">from</span> <span class="tok-str">"gsab-js/node"</span>;

<span class="tok-key">const</span> team = { name: <span class="tok-str">"team"</span>, fields: {
  id: { type: <span class="tok-str">"integer"</span>, primaryKey: <span class="tok-key">true</span> },
  name: { type: <span class="tok-str">"string"</span> },
  role: { type: <span class="tok-str">"string"</span>, default: <span class="tok-str">"member"</span> },
  status: { type: <span class="tok-str">"string"</span>, default: <span class="tok-str">"active"</span> },
} };

<span class="tok-key">const</span> db = <span class="tok-fn">connect</span>({ auth: <span class="tok-key">await</span> <span class="tok-fn">loopbackAuth</span>() }).<span class="tok-fn">sheet</span>(team);
<span class="tok-key">await</span> db.<span class="tok-fn">createSheet</span>(<span class="tok-str">"Team Directory"</span>);
<span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({ id: 1, name: <span class="tok-str">"Ada Lovelace"</span>, role: <span class="tok-str">"admin"</span> });
<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({ role: <span class="tok-str">"admin"</span> });`;

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="home">
        <section className="wrap home__open">
          <h1>A database your whole team can edit.</h1>
          <div className="home__offer">
            <div>
              <p>
                GSAB turns a Google Sheet into your app&apos;s backend. Your code uses Python or
                JavaScript. Everyone else opens the sheet.
              </p>
              <div className="home__cta">
                <Link className="btn btn--primary" href="/docs/introduction">
                  Get started
                </Link>
                <Link className="btn btn--ghost" href="/demo">
                  Try the live demo
                </Link>
              </div>
            </div>
            <InstallSwitcher compact />
          </div>
        </section>

        <section className="wrap home__stage" id="start" aria-label="The same data in code and in the sheet">
          <CopyCodeButtons>
            <CodeTabs
              chrome
              tabs={[
                { label: "Python", file: "app.py" },
                { label: "JavaScript", file: "app.js" },
              ]}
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
          <div>
            <HeroSheet />
          </div>
        </section>

        <section className="wrap home__points" id="features">
          <h2>What you get</h2>
          <ul>
            {POINTS.map(([name, text, href]) => (
              <li key={href}>
                <Link href={href}>
                  <strong>{name}</strong> {text}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="wrap home__limits" id="roadmap">
          <h2>When to use it</h2>
          <p>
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
