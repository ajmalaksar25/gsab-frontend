"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

function forPath(pathname) {
  const page = pathname.split("/").filter(Boolean).pop() ?? "home";
  return { cell: "A1", code: `await db.get("${page}")` };
}

/** The sheet row an element sits in, so the cell name matches the number in the gutter. */
export function cellOf(el) {
  const rows = [...document.querySelectorAll(".row, .turn__row")].filter(
    (r) => getComputedStyle(r).counterIncrement !== "none",
  );
  const row = el.matches(".row") ? el : el.querySelector(".turn__row, .row");
  return `A${rows.indexOf(row) + 1}`;
}

/** Shows the GSAB call for whatever is being read or pointed at: the nearest [data-fx]. */
export default function FormulaBar() {
  const pathname = usePathname();
  const [value, setValue] = useState({ cell: "A1", code: "" });

  useEffect(() => {
    setValue(forPath(pathname));
    const read = (el) => setValue({ cell: cellOf(el), code: el.dataset.fx });
    let last = null;
    const point = (event) => {
      const el = event.target.closest?.("[data-fx]");
      if (el && el !== last) read(el);
      last = el;
    };
    const show = (event) => setValue(event.detail);
    const seen = new IntersectionObserver(
      (entries) => entries.filter((e) => e.isIntersecting).forEach((e) => read(e.target)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    document.querySelectorAll("[data-fx]").forEach((el) => seen.observe(el));
    document.addEventListener("pointerover", point);
    document.addEventListener("focusin", point);
    window.addEventListener("gsab-fx", show);
    return () => {
      seen.disconnect();
      document.removeEventListener("pointerover", point);
      document.removeEventListener("focusin", point);
      window.removeEventListener("gsab-fx", show);
    };
  }, [pathname]);

  return (
    <div className="fx" aria-hidden="true">
      <span className="fx__cell">{value.cell}</span>
      <span className="fx__sign">fx</span>
      <code>{value.code}</code>
    </div>
  );
}
