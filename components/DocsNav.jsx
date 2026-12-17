"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";

function linksFor(docs, pathname, onNavigate) {
  return docs.map((d) => {
    const href = `/docs/${d.slug}`;
    const active = pathname === href;
    return (
      <Link
        key={d.slug}
        href={href}
        className={active ? "is-active" : ""}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
      >
        {d.title}
      </Link>
    );
  });
}

export default function DocsNav({ docs }) {
  const pathname = usePathname();
  const detailsRef = useRef(null);
  const close = () => {
    if (detailsRef.current) detailsRef.current.open = false;
  };

  return (
    <>
      <nav className="docs-nav docs-nav--desktop" aria-label="Documentation pages">
        {linksFor(docs, pathname)}
      </nav>
      <details className="docs-drawer" ref={detailsRef}>
        <summary>
          <span>Browse documentation</span>
          <span className="docs-drawer__chevron" aria-hidden="true">⌄</span>
        </summary>
        <nav className="docs-nav docs-nav--mobile" aria-label="Documentation pages">
          {linksFor(docs, pathname, close)}
        </nav>
      </details>
    </>
  );
}
