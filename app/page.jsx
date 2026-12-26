import Link from "next/link";

import Reveal from "../components/Reveal";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import HeroSheet from "../components/HeroSheet";
import CodeTabs from "../components/CodeTabs";
import CopyCodeButtons from "../components/CopyCodeButtons";
import InstallSwitcher from "../components/InstallSwitcher";
import { RevenueChart, SignupsChart } from "../components/ShowcaseCharts";
import { GITHUB, PY_VERSION } from "../lib/links";

export const metadata = {
  alternates: { canonical: "/" },
};

/* ---- feature tiles ---- */
const TILES = [
  {
    w: 2,
    title: "Sign in once",
    desc: "Browser sign-in with the minimal drive.file scope — no Cloud project, no JSON keys to wrangle.",
    chips: ["gsab auth login", "--full", "service account"],
    href: "/docs/authentication",
  },
  {
    w: 1,
    title: "Typed schemas",
    desc: "Fields, types, validation rules, primary keys and uniqueness — enforced on every write.",
    chips: ["Schema", "Field", "FieldType"],
    href: "/docs/schemas",
  },
  {
    w: 1,
    title: "Async CRUD",
    desc: "The verbs you expect, plus idempotent upsert on a primary key.",
    chips: ["insert()", "read()", "update()", "upsert()"],
    href: "/docs/crud",
  },
  {
    w: 2,
    title: "Field encryption",
    desc: "Flag a field as encrypted and GSAB seals it with Fernet before it ever reaches the sheet.",
    chips: ["Field(encrypted=True)"],
    href: "/docs/encryption",
  },
  {
    w: 2,
    title: "Terminal-native CLI",
    desc: "Manage auth, MCP access and policy guardrails straight from your shell — scriptable by design.",
    chips: ["gsab auth login", "gsab mcp", "gsab tui"],
    href: "/docs/cli",
  },
  {
    w: 1,
    title: "Agent-native",
    desc: "Installable skills + an MCP server let any agent — Claude, Codex, Cursor — use your sheet.",
    chips: ["MCP", "skills", "watch()"],
    href: "/docs/mcp",
  },
];

const pythonCodeHtml = `<span class="tok-com"># pip install gsab   ·   gsab auth login</span>
<span class="tok-key">import</span> asyncio
<span class="tok-key">from</span> cryptography.fernet <span class="tok-key">import</span> Fernet
<span class="tok-key">from</span> gsab <span class="tok-key">import</span> SheetConnection, Schema, Field, FieldType, SheetManager

schema = <span class="tok-fn">Schema</span>(<span class="tok-str">"users"</span>, [
    <span class="tok-fn">Field</span>(<span class="tok-str">"id"</span>, FieldType.INTEGER, required=<span class="tok-key">True</span>, unique=<span class="tok-key">True</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"email"</span>, FieldType.STRING, required=<span class="tok-key">True</span>),
    <span class="tok-fn">Field</span>(<span class="tok-str">"secret"</span>, FieldType.STRING, encrypted=<span class="tok-key">True</span>),
])

key = Fernet.generate_key().decode()  <span class="tok-com"># demo only — keep a stable key in an env var</span>

<span class="tok-key">async def</span> <span class="tok-fn">main</span>():
    db = <span class="tok-fn">SheetManager</span>(SheetConnection(), schema, encryption_key=key)
    <span class="tok-key">await</span> db.<span class="tok-fn">create_sheet</span>(<span class="tok-str">"My App DB"</span>)
    <span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({<span class="tok-str">"id"</span>: 101, <span class="tok-str">"email"</span>: <span class="tok-str">"ada@calc.org"</span>, <span class="tok-str">"secret"</span>: <span class="tok-str">"hunter2"</span>})
    <span class="tok-mut">print</span>(<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({<span class="tok-str">"id"</span>: 101}))

asyncio.<span class="tok-fn">run</span>(main())`;

const jsCodeHtml = `<span class="tok-com">// npm install gsab-js   ·   reads public sheets with zero auth</span>
<span class="tok-key">import</span> { connect } <span class="tok-key">from</span> <span class="tok-str">"gsab-js"</span>;
<span class="tok-key">import</span> { loopbackAuth } <span class="tok-key">from</span> <span class="tok-str">"gsab-js/node"</span>;

<span class="tok-key">const</span> schema = {
  name: <span class="tok-str">"users"</span>,
  fields: {
    id: { type: <span class="tok-str">"integer"</span>, primaryKey: <span class="tok-key">true</span> },
    email: { type: <span class="tok-str">"string"</span>, required: <span class="tok-key">true</span> },
    plan: { type: <span class="tok-str">"string"</span>, default: <span class="tok-str">"free"</span> },
  },
};

<span class="tok-key">const</span> db = <span class="tok-fn">connect</span>({ auth: <span class="tok-key">await</span> <span class="tok-fn">loopbackAuth</span>() }).<span class="tok-fn">sheet</span>(schema);
<span class="tok-key">await</span> db.<span class="tok-fn">createSheet</span>(<span class="tok-str">"My App DB"</span>);
<span class="tok-key">await</span> db.<span class="tok-fn">insert</span>({ id: 101, email: <span class="tok-str">"ada@calc.org"</span>, plan: <span class="tok-str">"pro"</span> });
console.<span class="tok-fn">log</span>(<span class="tok-key">await</span> db.<span class="tok-fn">read</span>({ id: 101 }));`;

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main id="main-content">
        {/* ---------------- hero ---------------- */}
        <section className="hero">
          <div className="wrap hero__grid">
            <div className="hero__copy">
              <h1 className="display">
                Google Sheets,
                <br />
                as your <em>backend</em>.
              </h1>
              <p className="hero__lead">
                GSAB gives you a database-like interface over Google Sheets — schemas,
                validation, encryption and async CRUD. Sign in once; no Google Cloud setup
                required.
              </p>
              <div className="hero__cta">
                <Link className="btn btn--primary" href="#start">
                  Get started
                  <span className="btn__arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
                <Link className="btn btn--ghost" href="/demo">
                  <span className="demo-live__dot" aria-hidden="true" />
                  See it live
                </Link>
                <Link className="btn btn--ghost hide-sm" href="/docs">
                  Read the docs
                </Link>
              </div>
              <InstallSwitcher compact />
              <div className="hero__meta">
                <a className="hero__ver" href={`${GITHUB}/releases`} target="_blank" rel="noreferrer">
                  <span className="hero__ver-dot" aria-hidden="true" />
                  v{PY_VERSION}
                </a>
                <span>MIT licensed</span>
                <span>Python 3.9+ · Node 18+</span>
              </div>
            </div>

            <div className="hero__visual">
              <HeroSheet />
            </div>
          </div>
        </section>

        {/* ---------------- features (tiles) ---------------- */}
        <section className="band" id="features">
          <div className="wrap">
            <Reveal className="section-head">
              <span className="eyebrow">What you get</span>
              <h2>A spreadsheet that behaves like a database.</h2>
              <p>
                Everything you'd reach for in an ORM, mapped onto a surface you already know how
                to read, share and audit.
              </p>
            </Reveal>
            <Reveal className="tiles" delay={60}>
              {TILES.map((t) => (
                <Link className={`tile tile--w${t.w}`} key={t.title} href={t.href}>
                  <div className="tile__body">
                    <h3>{t.title}</h3>
                    <p>{t.desc}</p>
                    <div className="tile__chips">
                      {t.chips.map((c) => (
                        <code key={c}>{c}</code>
                      ))}
                    </div>
                  </div>
                  <div className="tile__foot">
                    <span className="tile__cta">
                      Learn more <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </Link>
              ))}
            </Reveal>
          </div>
        </section>

        {/* ---------------- quickstart ---------------- */}
        <section className="band" id="start">
          <div className="wrap">
            <Reveal className="section-head section-head--center">
              <span className="eyebrow">Two-minute start</span>
              <h2>From install to first row.</h2>
              <p>Install it, sign in, define a schema. That's the whole ceremony.</p>
            </Reveal>

            <Reveal as="ol" className="steprow" delay={40}>
              <li className="stepcard">
                <span className="stepcard__n">01</span>
                <h4>Install</h4>
                <p>
                  <code>pip install gsab</code> or <code>npm install gsab-js</code> — pick the
                  language you already use.
                </p>
              </li>
              <li className="stepcard">
                <span className="stepcard__n">02</span>
                <h4>Sign in</h4>
                <p>
                  <code>gsab auth login</code> opens your browser. Public sheets need no sign-in
                  at all in JS.
                </p>
              </li>
              <li className="stepcard">
                <span className="stepcard__n">03</span>
                <h4>Define &amp; write</h4>
                <p>Declare a typed schema and start inserting — validation included.</p>
              </li>
            </Reveal>

            <CopyCodeButtons>
              <Reveal delay={120}>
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
              </Reveal>
            </CopyCodeButtons>
          </div>
        </section>

        {/* ---------------- showcase (lightweight charts) ---------------- */}
        <section className="band" id="showcase">
          <div className="wrap">
            <Reveal className="section-head">
              <span className="eyebrow">Proof of concept</span>
              <h2>Your data, charted live.</h2>
              <p>
                These lightweight SVG charts visualize the same kind of sheet data GSAB reads
                back with <code>read()</code> or <code>to_dataframe()</code>. No embedded runtime,
                no database — just a sheet.
              </p>
            </Reveal>
            <div className="showcase__grid">
              <Reveal className="showcase__card">
                <RevenueChart />
              </Reveal>
              <Reveal className="showcase__card" delay={100}>
                <SignupsChart />
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------------- auth modes ---------------- */}
        <section className="band" id="auth">
          <div className="wrap">
            <Reveal className="section-head">
              <span className="eyebrow">Friction-free auth</span>
              <h2>Two ways in.</h2>
              <p>
                Pick the path that fits. The easy one needs nothing from Google Cloud; the DIY
                one hands you the keys.
              </p>
            </Reveal>
            <div className="modes">
              <Reveal className="mode mode--easy">
                <span className="mode__tag">Easy mode · default</span>
                <h3>Just sign in</h3>
                <p>
                  One browser sign-in with the minimal <code>drive.file</code> scope — no Cloud
                  project, no consent-screen wall. GSAB manages the sheets it creates for you.
                </p>
                <div className="mode__cmd">
                  <span className="tok-key">$</span> gsab auth login
                </div>
              </Reveal>

              <Reveal className="mode" delay={100}>
                <span className="mode__tag">DIY mode</span>
                <h3>Bring your own</h3>
                <p>Reach your existing sheets or wire up your own credentials.</p>
                <ul>
                  <li>
                    <code>--full</code> for access to all your sheets
                  </li>
                  <li>
                    <code>--client-secrets</code> for your own OAuth app
                  </li>
                  <li>gcloud ADC &amp; service accounts, auto-detected</li>
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------------- roadmap ---------------- */}
        <section className="band" id="roadmap">
          <div className="wrap">
            <Reveal className="section-head">
              <span className="eyebrow">Roadmap</span>
              <h2>Built in the open.</h2>
              <p>What ships in {PY_VERSION} today, and what&apos;s coming next.</p>
            </Reveal>
            <div className="modes">
              <Reveal className="mode mode--easy">
                <span className="mode__tag">Shipped · v{PY_VERSION}</span>
                <h3>Available now</h3>
                <ul className="rm-done">
                  <li>Friction-free auth (drive.file) + CLI</li>
                  <li>Schemas, validation &amp; field encryption</li>
                  <li>Async CRUD with rich filters, including $or</li>
                  <li>upsert() + enforced primary keys</li>
                  <li>In-memory connection — test your app without Google</li>
                  <li>Type-correct server-side query() — Google Visualization</li>
                  <li>Reactive watch() — live reads (Experimental)</li>
                  <li>One-call public sharing (reader/commenter/writer)</li>
                  <li>MCP server — use your sheets from any AI agent</li>
                  <li>Access control (AccessPolicy) + security CI</li>
                  <li>Access-control TUI (gsab tui) — manage access, watch live activity</li>
                  <li>Multi-tab tables, typed schema builders &amp; safe select() query builder</li>
                  <li>pandas bridge + native in-sheet charts</li>
                  <li>LLM-friendly errors · installable agent skills</li>
                  <li>
                    JavaScript client — <Link href="/docs/javascript">gsab-js on npm</Link>:
                    browser/Edge/Node CRUD, Web Crypto auth, React hooks, AccessPolicy &amp; Standard Schema
                  </li>
                </ul>
              </Reveal>
              <Reveal className="mode" delay={100}>
                <span className="mode__tag">On the way</span>
                <h3>Coming next</h3>
                <ul>
                  <li>Field-level encryption &amp; native charts in gsab-js</li>
                  <li>Rate-aware write batching / pooling</li>
                  <li>One-click hosted sign-in broker</li>
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------------- closing ---------------- */}
        <section className="closing">
          <div className="wrap">
            <Reveal>
              <span className="eyebrow">Ship it</span>
              <h2>
                Your next backend is <em>one sheet</em> away.
              </h2>
              <p>
                Prototype, ship a side project, or back a small app — without standing up a
                database.
              </p>
              <div className="closing__cta">
                <InstallSwitcher />
                <Link className="btn btn--primary" href="/docs">
                  Read the docs
                  <span className="btn__arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
