import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import Link from "next/link";
import { pageMeta } from "../../lib/page-meta";

export const metadata = pageMeta({
  title: "Terms of Service",
  description: "The terms governing use of the GSAB software and website.",
  path: "/terms",
});

export default function Terms() {
  return (
    <>
      <SiteHeader />
      <main className="sheet" id="main-content">
        <header className="row top">
          <h1>Terms of Service</h1>
          <p>Last updated: 31 December 2026</p>
        </header>

        <section className="row clause">
          <h2>What this covers</h2>
          <div>
            <p>
              By using <code>gsab</code>, <code>gsab-js</code>, the MCP server or this website, you agree to
              these terms.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>License and warranty</h2>
          <div>
            <p>
              GSAB is open source under the MIT License (<a href="https://github.com/ajmalaksar25/gsab/blob/master/LICENSE.md" target="_blank" rel="noreferrer">
                Python
              </a>
              ,{" "}
              <a href="https://github.com/ajmalaksar25/gsab-js/blob/master/LICENSE" target="_blank" rel="noreferrer">
                JavaScript
              </a>
              ). The software and this website are provided “as is”, without warranty of any kind, express or
              implied.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Your responsibilities</h2>
          <div>
            <p>
              You are responsible for your Google Account, the data in your spreadsheets, the apps you build
              with GSAB, and following Google's terms and the law.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Live demo</h2>
          <div>
            <p>
              The <Link href="/demo">live demo</Link> writes to a public Google Sheet. Use made-up names and
              email addresses only. No personal, confidential or unlawful content, no spam, and no automated
              abuse or disruption.
            </p>
            <p>
              Anyone can read, edit, delete or reset entries. Nothing there is private, and nothing is
              guaranteed to stay or to work. I may limit, reset or remove the demo without notice.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>No affiliation with Google</h2>
          <div>
            <p>
              GSAB is an independent project by Ajmal Aksar. It is not affiliated with, endorsed by or
              sponsored by Google LLC. “Google Sheets” and “Google Drive” are trademarks of Google LLC.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Liability</h2>
          <div>
            <p>
              To the maximum extent permitted by law, the authors and contributors are not liable for any
              damages arising from use of the software or this website.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Changes and contact</h2>
          <div>
            <p>
              I may update these terms; continued use means you accept them. Questions:{" "}
              <a href="mailto:ajmalaksar25@gmail.com">ajmalaksar25@gmail.com</a>.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
