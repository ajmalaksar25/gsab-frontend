import Link from "next/link";

import { GITHUB, PYPI } from "../lib/links";
import DocsSearch from "./DocsSearch";
import ThemeToggle from "./ThemeToggle";

export default function SiteHeader() {
  return (
    <header className="site-head">
      <div className="wrap site-head__inner">
        <Link className="brand" href="/" aria-label="GSAB home">
          <span className="brand__mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          GSAB
        </Link>
        <nav className="site-nav" aria-label="Primary navigation">
          <Link href="/docs">Docs</Link>
          <Link href="/demo">Demo</Link>
          <Link className="hide-sm" href="/#features">Features</Link>
          <Link className="hide-sm" href="/#start">Quickstart</Link>
          <a className="hide-sm" href={GITHUB} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a className="nav-cta hide-sm" href={PYPI} target="_blank" rel="noreferrer">
            PyPI ↗
          </a>
          <DocsSearch />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
