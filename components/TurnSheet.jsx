"use client";

// The live demo sheet, read here in the visitor's browser with gsab-js (it is public, so there is
// no sign-in). As the page scrolls, each row turns over and shows the call that would insert it.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { connect } from "gsab-js";
import { useSheet } from "gsab-js/react";

import { DEMO_SHEET_ID, SEED_ROWS } from "../lib/demo-shared";
import { usePauseWhenHidden } from "../lib/use-pause-when-hidden";

const db = connect(DEMO_SHEET_ID).sheet();
const FIELDS = ["name", "role", "status"];

function insertCall(row) {
  const data = ["id", ...FIELDS].map((f) => `"${f}": ${f === "id" ? Number(row.id) : JSON.stringify(String(row[f] ?? ""))}`);
  return `await db.insert({${data.join(", ")}})`;
}

export default function TurnSheet({ children }) {
  const { rows, loading, cache } = useSheet(db, { key: "id", interval: 3000 });
  usePauseWhenHidden(cache);
  const live = !loading && rows.length > 0;
  const data = (live ? [...rows].sort((a, b) => Number(a.id) - Number(b.id)) : SEED_ROWS).slice(0, 5);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    const stage = el.querySelector(".turn__stage");
    const sheet = el.querySelector(".turn__sheet");
    let frame = 0;
    const draw = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const run = getComputedStyle(stage).position === "sticky" ? box.height - innerHeight : 0;
      const turning = [...el.querySelectorAll(".turn__row")];
      // Hold the front for a moment, turn the rows one after another, then hold the back.
      const scrolled = run > 0 ? -box.top / run : 0;
      const progress = Math.min(1, Math.max(0, (scrolled - 0.12) / 0.72)) * (turning.length + 1);
      turning.forEach((row, i) => {
        const t = Math.min(1, Math.max(0, (progress - i) / 2));
        const eased = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
        row.style.setProperty("--turn", `${(eased * 180).toFixed(1)}deg`);
        row.toggleAttribute("data-turned", eased > 0.5);
      });
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    // Rows that no longer fit the pinned window (zoom, wide letter spacing) lie still instead.
    const fit = () => {
      el.removeAttribute("data-still");
      const last = sheet.lastElementChild;
      el.toggleAttribute("data-still", last.offsetTop + last.offsetHeight > sheet.clientHeight + 1);
      ask();
    };
    fit();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", fit);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", fit);
    };
  }, [data.length]);

  return (
    <section className="turn" ref={ref} data-fx='useSheet(db, { key: "id" })'>
      <div className="turn__stage">
        <div className="row turn__intro">
          {children}
          <Link href="/demo">Edit it in the demo</Link>
        </div>
        <div className="turn__sheet" role="table" aria-label="Team Directory, a public Google Sheet">
          <div className="turn__row turn__row--head" role="row">
            <div className="turn__face turn__front">
              <span className="turn__id" role="columnheader">id</span>
              {FIELDS.map((f) => (
                <span key={f} className={`turn__${f}`} role="columnheader">{f}</span>
              ))}
            </div>
            <div className="turn__face turn__back" aria-hidden="true">
              <code>{'db = SheetManager(conn, team)'}</code>
            </div>
          </div>
          {data.map((row) => (
            <div className="turn__row" role="row" key={String(row.id)}>
              <div className="turn__face turn__front">
                <span className="turn__id" role="cell">{String(row.id)}</span>
                {FIELDS.map((f) => (
                  <span key={f} className={`turn__${f} is-${f === "status" ? row[f] : "text"}`} role="cell">
                    {String(row[f] ?? "")}
                  </span>
                ))}
              </div>
              <div className="turn__face turn__back" aria-hidden="true">
                <code>{insertCall(row)}</code>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
