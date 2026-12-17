import Link from "next/link";

import { AUTHOR_SITE, EMAIL, GITHUB, ISSUES, PYPI } from "../lib/links";

export default function SiteFooter() {
  return (
    <footer className="foot">
      <div className="wrap foot__inner">
        <div className="foot__brand">
          GSAB
          <span>Google Sheets as a Backend</span>
        </div>
        <nav className="foot__links" aria-label="Footer navigation">
          <Link href="/docs">Docs</Link>
          <a href={PYPI} target="_blank" rel="noreferrer">
            PyPI
          </a>
          <a href={GITHUB} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <Link href="/#start">Quickstart</Link>
          <Link href="/#roadmap">Roadmap</Link>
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
