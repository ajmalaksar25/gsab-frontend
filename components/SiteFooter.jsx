import Link from "next/link";

import { AUTHOR_SITE, EMAIL, GITHUB, ISSUES, NPM_JS, PYPI, ROADMAP } from "../lib/links";

export default function SiteFooter() {
  return (
    <footer className="foot">
      <div className="foot__inner">
        <div className="foot__brand">
          GSAB
          <span>Google Sheets as a Backend</span>
        </div>
        <nav className="foot__links" aria-label="Footer navigation">
          <Link href="/docs">Docs</Link>
          <Link href="/ai-agents">AI agents</Link>
          <a href={PYPI} target="_blank" rel="noreferrer">
            PyPI
          </a>
          <a href={NPM_JS} target="_blank" rel="noreferrer">
            npm
          </a>
          <a href={GITHUB} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <Link href="/changelog">Changelog</Link>
          <a href={ROADMAP} target="_blank" rel="noreferrer">
            Roadmap
          </a>
          <a href={ISSUES} target="_blank" rel="noreferrer">
            Feedback
          </a>
          <a href={`mailto:${EMAIL}`}>Contact</a>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
        <div className="foot__by">
          Built by{" "}
          <a href={AUTHOR_SITE} target="_blank" rel="noreferrer">
            Ajmal Aksar
          </a>
        </div>
      </div>
    </footer>
  );
}
