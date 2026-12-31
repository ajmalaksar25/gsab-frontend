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
          <p>Last updated: 17 December 2026</p>
        </header>

        <section className="row clause">
          <h2>Acceptance</h2>
          <div>
            <p>
              By using the GSAB software or this website, you agree to these terms. If you do not
              agree, do not use them.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>The software & license</h2>
          <div>
            <p>
              GSAB is open-source software provided under the MIT License. It is provided “as
              is”, without warranty of any kind, express or implied. See the LICENSE file in the
              repository for the full text.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Your responsibilities</h2>
          <div>
            <p>
              You are responsible for your use of your own Google Account, for complying with
              Google's terms of service and applicable laws, and for the data you store in your
              spreadsheets.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Shared demo acceptable use</h2>
          <div>
            <p>
              The <Link href="/demo">live demo</Link> writes to a public, shared Google Sheet. Use only
              fictional example names and email addresses. Do not submit real personal data,
              sensitive or confidential information, unlawful content, or spam, and do not
              automate abusive writes or attempts to disrupt the demo for other visitors.
            </p>
            <p>
              The shared sheet has no privacy, integrity, retention or availability guarantee:
              entries may be read, edited, deleted or reset by anyone at any time, and we may
              reset, rate-limit, suspend or remove demo access without notice.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>No affiliation</h2>
          <div>
            <p>
              GSAB is an independent project and is not affiliated with, endorsed by, or
              sponsored by Google LLC. “Google Sheets” and “Google Drive” are trademarks of
              Google LLC.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Limitation of liability</h2>
          <div>
            <p>
              To the maximum extent permitted by law, the authors and contributors are not liable
              for any damages arising from use of the software or website.
            </p>
          </div>
        </section>

        <section className="row clause">
          <h2>Changes & contact</h2>
          <div>
            <p>
              We may update these terms; continued use constitutes acceptance. Questions:{" "}
              <a href="mailto:ajmalaksar25@gmail.com">ajmalaksar25@gmail.com</a>.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
