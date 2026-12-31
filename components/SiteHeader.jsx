import Link from "next/link";

import DocsSearch from "./DocsSearch";
import FormulaBar from "./FormulaBar";
import SheetTabs from "./SheetTabs";
import ThemeToggle from "./ThemeToggle";

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
      <path className="mark__front" d="M2 2h20v12l-8 8H2z" />
      <path className="mark__back" d="M22 14h-8v8z" />
    </svg>
  );
}

export default function SiteHeader() {
  return (
    <>
      <header className="head">
        <Link className="brand" href="/" aria-label="GSAB home">
          <Mark />
          GSAB
        </Link>
        <FormulaBar />
        <div className="head__tools">
          <DocsSearch />
          <ThemeToggle />
        </div>
      </header>
      <SheetTabs />
    </>
  );
}
