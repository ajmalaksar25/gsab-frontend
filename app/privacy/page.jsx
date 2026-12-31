import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import Link from "next/link";
import { pageMeta } from "../../lib/page-meta";

export const metadata = pageMeta({
  title: "Privacy Policy",
  description: "How the GSAB software and website handle your data.",
  path: "/privacy",
});

export default function Privacy() {
  return (
    <>
      <SiteHeader />
      <main className="sheet" id="main-content">
        <header className="row top">
          <h1>Privacy Policy</h1>
          <p>Last updated: 31 December 2026</p>
        </header>

        <section className="row clause">
          <h2>What this covers</h2>
          <div>
            <p>
              The Python library and command-line tool <code>gsab</code>, the JavaScript client{" "}
              <code>gsab-js</code>, the MCP server and this website. GSAB is an independent project by
              Ajmal Aksar.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Google data</h2>
          <div>
            <p>
              By default, GSAB asks Google for the <code>drive.file</code> scope: access only to files it
              created or you opened with it. It cannot see the rest of your Drive. In Python,{" "}
              <code>gsab auth login --full</code> asks for all your spreadsheets and your whole Google Drive.
              Some <code>gsab-js</code> sign-in methods use the <code>spreadsheets</code> scope or the ones
              you set.
            </p>
            <p>
              GSAB reads and writes sheets only as you direct. Your sheet data goes straight between the
              machine running GSAB and Google. I do not receive, sell or share it.
            </p>
            <p>
              GSAB's use and transfer of information received from Google APIs adheres to the{" "}
              <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Sign-in tokens and deletion</h2>
          <div>
            <p>
              Tokens stay on your side. Python saves them in your system keychain, or in{" "}
              <code>token.json</code> in gsab's config folder. In Node, <code>loopbackAuth()</code> saves{" "}
              <code>token-js.json</code> in gsab's app-data folder. The other <code>gsab-js</code> methods
              keep access tokens in memory only.
            </p>
            <p>
              <code>gsab auth logout</code> deletes the Python token; delete <code>token-js.json</code>{" "}
              yourself. Neither ends GSAB's access at Google: do that in your{" "}
              <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">
                Google Account permissions
              </a>
              . Delete sheets in Google Drive.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Other connections</h2>
          <div>
            <p>
              The Python command-line tool asks <code>pypi.org</code> for the newest version at most once a
              day. It sends no Google data. <code>GSAB_NO_UPDATE_CHECK=1</code> turns it off.
            </p>
            <p>
              The MCP server runs on your machine, but the sheet data it returns goes to your AI agent and
              its provider.
            </p>
            <p>
              Apps other people build with GSAB have their own privacy policies.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>This website</h2>
          <div>
            <p>
              No accounts, no analytics, no cookies. Your browser stores your theme and code language
              choice.
            </p>
            <p>
              The home page and the <Link href="/demo">live demo</Link> read public sheets from Google in your
              browser, so Google sees your IP address.
            </p>
            <p>
              What you submit in the demo goes into a public Google Sheet. Anyone can read, edit, delete or
              reset it. Do not enter personal or sensitive data.
            </p>
            <p>
              The demo keeps your IP address briefly in memory to limit abuse. Vercel hosts this site and
              keeps request and error logs, including IP address and user agent.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Changes and contact</h2>
          <div>
            <p>
              When this policy changes, so does the date above. Questions:{" "}
              <a href="mailto:ajmalaksar25@gmail.com">ajmalaksar25@gmail.com</a>.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
