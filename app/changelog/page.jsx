import ReactMarkdown from "react-markdown";

import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";
import { getReleases } from "../../lib/changelog";
import { ROADMAP } from "../../lib/links";
import { pageMeta } from "../../lib/page-meta";

export const revalidate = 3600;

export const metadata = pageMeta({
  title: "Changelog",
  description:
    "Every release of GSAB for Python and JavaScript, newest first: what was added, what changed, what was fixed, and how to update.",
  path: "/changelog",
});

const LANGUAGES = ["Python", "JavaScript"];
const SHORT = 3;

const day = (date) => new Date(date).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });

function Release({ id, language, version, date, summary, changes, count }) {
  return (
    <section className="row clause release" id={id} data-language={language} data-fx={`await db.get("${version}")`}>
      <div>
        <h2>
          <a href={`#${id}`}>
            {language} {version}
          </a>
        </h2>
        <time dateTime={date}>{day(date)}</time>
      </div>
      <div>
        {summary && <ReactMarkdown>{summary}</ReactMarkdown>}
        {count > SHORT ? (
          <details>
            <summary>All {count} changes</summary>
            <ReactMarkdown>{changes}</ReactMarkdown>
          </details>
        ) : (
          <ReactMarkdown>{changes}</ReactMarkdown>
        )}
      </div>
    </section>
  );
}

export default async function Changelog() {
  const releases = await getReleases();
  return (
    <>
      <SiteHeader />
      <main className="sheet changelog" id="main-content">
        <header className="row top">
          <h1>GSAB changelog</h1>
          <div>
            <p>
              Every release, newest first. Update with <code>pip install -U gsab</code> or{" "}
              <code>npm install gsab-js@latest</code>.
            </p>
            <p>
              What comes next is on the{" "}
              <a href={ROADMAP} target="_blank" rel="noreferrer">
                roadmap
              </a>
              .
            </p>
          </div>
        </header>
        <fieldset className="row changelog__pick">
          <legend className="sr-only">Show releases for</legend>
          {["Both", ...LANGUAGES].map((name) => (
            <label key={name} className="lang-tab">
              <input className="sr-only" type="radio" name="language" value={name} defaultChecked={name === "Both"} />
              {name}
            </label>
          ))}
        </fieldset>
        {releases.map((release) => (
          <Release key={release.id} {...release} />
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
