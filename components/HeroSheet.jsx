"use client";

// The hero "spreadsheet" is not a mock — it's the live demo sheet, read right here in the
// visitor's browser with gsab-js (no auth: it's a public sheet). Falls back to the seed rows
// while the first snapshot loads (and for the prerendered HTML), so it never renders empty.
import Link from "next/link";
import { connect } from "gsab-js";
import { useSheet } from "gsab-js/react";

import { DEMO_SHEET_ID, SEED_ROWS } from "../lib/demo-shared";
import { usePauseWhenHidden } from "../lib/use-pause-when-hidden";

const db = connect(DEMO_SHEET_ID).sheet();

const FIELDS = ["id", "name", "role", "status"];

export default function HeroSheet() {
  const { rows, loading, cache } = useSheet(db, { key: "id", interval: 3000 });
  usePauseWhenHidden(cache);
  const live = !loading && rows.length > 0;
  const allRows = live ? [...rows].sort((a, b) => Number(a.id) - Number(b.id)) : SEED_ROWS;
  const data = allRows.slice(0, 6);

  // Column C (email) is left out, the way Sheets shows a hidden column.
  const letters = ["A", "B", "D", "E"];
  const cells = [{ cls: "gcell gcell--corner", t: "" }];
  letters.forEach((l) => cells.push({ cls: "gcell gcell--colhead", t: l }));
  cells.push({ cls: "gcell gcell--rownum", t: "1" });
  FIELDS.forEach((f) => cells.push({ cls: "gcell gcell--field", t: f }));
  data.forEach((row, ri) => {
    cells.push({ cls: "gcell gcell--rownum", t: String(ri + 2) });
    FIELDS.forEach((f, ci) => {
      let cls = "gcell gcell--val";
      if (f === "status") cls += ` demo-status--${String(row[f])}`;
      if (f === "role" && ri === 0) cls += " gcell--active";
      cells.push({ cls, t: String(row[f] ?? "") });
    });
  });

  return (
    <>
      <div className="gs" aria-hidden="true">
        <div className="gs__chrome">
          <span className="gs__dots">
            <i />
            <i />
            <i />
          </span>
          <span className="gs__title">Team Directory</span>
        </div>
        <div className="gs__tabs">
          <span className="is-active">team</span>
          <span className="gs__tabadd">+</span>
        </div>
        <div className="gs__formula">
          <span className="gs__fx">fx</span>
          <code>{'useSheet(db, { key: "id" })'}</code>
        </div>
        <div className="gs__grid">
          {cells.map((c, i) => (
            <div key={i} className={c.cls} style={{ animationDelay: `${0.1 + i * 0.011}s` }}>
              {c.t}
            </div>
          ))}
        </div>
      </div>
      <Link className="gs__live" href="/demo">
        <span className={`demo-live__dot${live ? "" : " gs__live-dot--warming"}`} />
        This is a real Google Sheet, read {live ? "live" : "by your browser"}. Edit it in the demo.
      </Link>
    </>
  );
}
