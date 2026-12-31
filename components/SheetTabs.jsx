"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { GITHUB } from "../lib/links";

const TABS = [
  ["/", "Home"],
  ["/docs", "Docs"],
  ["/demo", "Demo"],
];

/** Site navigation, as the tabs along the bottom of a spreadsheet. */
export default function SheetTabs() {
  const pathname = usePathname();
  return (
    <nav className="tabs" aria-label="Primary navigation">
      {TABS.map(([href, label]) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className={active ? "is-active" : ""} aria-current={active ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
      <a href={GITHUB} target="_blank" rel="noreferrer">
        GitHub <span aria-hidden="true">↗</span>
      </a>
    </nav>
  );
}
