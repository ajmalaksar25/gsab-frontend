import Link from "next/link";

import CopyButton from "../../components/CopyButton";
import CopyCodeButtons from "../../components/CopyCodeButtons";
import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";
import { pageMeta } from "../../lib/page-meta";

export const metadata = pageMeta({
  title: "Connect Claude, Codex or Cursor to Google Sheets",
  description:
    "Connect Claude, Codex or Cursor to Google Sheets for free, with no Google Cloud project. Your agent updates rows, and you can edit any row yourself.",
  path: "/ai-agents",
});

const COLUMNS = ["order", "customer", "cake", "pickup", "paid"];
const ORDERS = [
  ["1", "Meera", "chocolate", "Friday", "no"],
  ["2", "Sam", "lemon", "Saturday", "no"],
  ["3", "Lina", "carrot", "Saturday", "yes"],
];
const AFTER_YOU = [[...ORDERS[0].slice(0, 4), "yes"], ...ORDERS.slice(1)];

const SETTINGS = `{
  "mcpServers": {
    "gsab": {
      "command": "gsab",
      "args": ["mcp"]
    }
  }
}`;

const ASKS = [
  'Make a Google Sheet called "Shop stock" with item, count and reorder level. Add ten sample items and list anything below its reorder level.',
  'Make a sheet called "Study tracker" with class, topic, due date and done. Add three sample assignments and show what is due this week.',
  "Use this sheet: [paste your Google Sheet link]. List every open task for this week, and mark task 12 done.",
  'Make a sheet called "Saturday workshop" with time, room and topic. Add four sample sessions, then make the sheet public so I can share the link.',
];

function Said({ by, children }) {
  return (
    <div className={`said said--${by === "You" ? "people" : "code"}`}>
      <b>{by}</b>
      <p>{children}</p>
    </div>
  );
}

function Orders({ rows, changed }) {
  return (
    <table className={`orders${changed ? "" : " orders--new"}`} aria-label={changed ? "The sheet after your change" : "The sheet Claude made"}>
      <thead>
        <tr>
          {COLUMNS.map((name) => (
            <th key={name} scope="col">{name}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]}>
            {row.map((value, i) => (
              <td key={COLUMNS[i]} className={changed && row[0] === "1" && i === 4 ? "is-changed" : undefined}>
                {value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function AiAgents() {
  return (
    <>
      <SiteHeader />
      <main className="sheet guide" id="main-content">
        <header className="row top" data-fx="gsab mcp">
          <h1>A Google Sheet your AI agent can edit</h1>
          <div>
            <p>
              GSAB connects Claude Code, Claude Desktop, Codex or Cursor to Google Sheets. Your agent creates sheets
              and edits rows, and you can fix any row yourself. GSAB is free; your AI app is separate.
            </p>
            <a className="btn" href="#setup">Set it up</a>
          </div>
        </header>

        <section aria-labelledby="example">
          <div className="row step-head">
            <h2 id="example">A real example with Claude Code</h2>
            <p>The orders are sample data.</p>
          </div>
          <div className="row step" data-fx='create_sheet("Sample cake orders")'>
            <h3>You list three sample orders. Claude creates the sheet and rows.</h3>
            <div>
              <Said by="You">
                Make a Google Sheet called &quot;Sample cake orders&quot; with order, customer, cake, pickup and paid.
                Add order 1: Meera, chocolate, Friday, not paid. Order 2: Sam, lemon, Saturday, not paid. Order 3:
                Lina, carrot, Saturday, paid.
              </Said>
              <Orders rows={ORDERS} />
            </div>
          </div>
          <div className="row step" data-fx="yes">
            <h3>You open the sheet and mark Meera as paid by hand.</h3>
            <Orders rows={AFTER_YOU} changed />
          </div>
          <div className="row step" data-fx='read({"paid": "no"})'>
            <h3>You ask who still has to pay. Claude checks: only Sam.</h3>
            <div>
              <Said by="You">Who still has to pay?</Said>
              <Said by="Claude">
                Only Sam still has to pay, for order 2 (lemon, pickup Saturday). Meera&apos;s order now shows as paid
                in the sheet. It was no when I added it and checked it earlier, and I haven&apos;t changed it since,
                so it was updated somewhere else.
              </Said>
              <p className="step__end">You both edit the same sheet, so your agent sees any row you fix the next time it reads it.</p>
            </div>
          </div>
        </section>

        <section className="row clause setup" id="setup" data-fx="claude mcp add gsab -- gsab mcp">
          <h2>Set it up in three steps</h2>
          <ol>
            <li>
              <p>Install GSAB. It needs Python 3.10 or later on your computer.</p>
              <CopyButton text={'pip install "gsab[mcp]"'} />
            </li>
            <li>
              <p>Sign in with Google once, in your browser. You don&apos;t need a Google Cloud project.</p>
              <CopyButton text="gsab auth login" />
            </li>
            <li>
              <p>
                Add GSAB to your AI app. <Link href="/docs/mcp">Other apps and help</Link> are in the docs.
              </p>
              <h3>Claude Code</h3>
              <CopyButton text="claude mcp add gsab -- gsab mcp" />
              <h3>Codex</h3>
              <CopyButton text="codex mcp add gsab -- gsab mcp" />
              <h3>Cursor and Claude Desktop</h3>
              <p>
                Paste this into <code>~/.cursor/mcp.json</code> or <code>claude_desktop_config.json</code>.
              </p>
              <CopyCodeButtons className="settings">
                <pre>
                  <code>{SETTINGS}</code>
                </pre>
              </CopyCodeButtons>
            </li>
          </ol>
        </section>

        <section className="row clause asks" data-fx='insert({"item": "flour", "amount": "4.50"})'>
          <h2>Things you can ask</h2>
          <ul>
            {ASKS.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>

        <section className="row clause" data-fx="gsab mcp --read-only">
          <h2>What your agent can reach</h2>
          <dl className="answers">
            <div>
              <dt>Can Claude edit Google Sheets directly?</dt>
              <dd>
                Yes, once you connect GSAB to Claude Code or Claude Desktop. It can create sheets, add, read, change or
                delete rows, and make sheets public. GSAB does not work on the Claude or ChatGPT websites.
              </dd>
            </div>
            <div>
              <dt>What can it see in my Google Drive?</dt>
              <dd>
                By default, only sheets GSAB made and ones you choose. Paste a sheet link and pick it in Google&apos;s
                file window. Data it reads goes to your AI app&apos;s provider, never to GSAB.
              </dd>
            </div>
            <div>
              <dt>Can I stop it changing anything?</dt>
              <dd>
                Yes. Use <code>gsab mcp --read-only</code> in step 3, and your agent can only read, never change, delete
                or share. A <Link href="/docs/access-control">policy file</Link> can limit it to named sheets.
              </dd>
            </div>
            <div>
              <dt>What if it gets something wrong?</dt>
              <dd>
                Open the sheet and fix any row yourself. Deleted rows are permanent for the agent, but Google Sheets
                keeps version history you can restore from.
              </dd>
            </div>
          </dl>
        </section>

        <section className="row clause">
          <h2>When not to use GSAB</h2>
          <p>
            Skip GSAB if many people or agents write at once all day. Avoid it for big data or when a mistake costs you
            money. Use a real database there.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
