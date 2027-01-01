"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { SEED_ROWS } from "../lib/demo-shared";
import { useNearViewport } from "../lib/use-pause-when-hidden";

const TeamFeed = dynamic(() => import("./TeamFeed"), { ssr: false });
// Shares of the scroll through this section: the front holds, the rows turn, the back holds.
const HOLD_FRONT = 0.12;
const TURNING = 0.72;
const FIELDS = ["name", "role", "status"];

function insertCall(row) {
  const data = ["id", ...FIELDS].map((f) => `"${f}": ${f === "id" ? Number(row.id) : JSON.stringify(String(row[f] ?? ""))}`);
  return `await db.insert({${data.join(", ")}})`;
}

export default function TurnSheet({ children }) {
  const [rows, setRows] = useState(SEED_ROWS);
  const data = [...rows].sort((a, b) => Number(a.id) - Number(b.id)).slice(0, 5);
  const shown = JSON.stringify(data);
  const ref = useRef(null);
  const sheetRef = useRef(null);
  const near = useNearViewport(sheetRef);

  useEffect(() => {
    const el = ref.current;
    const stage = el.querySelector(".turn__stage");
    const sheet = sheetRef.current;
    const turning = [...el.querySelectorAll(".turn__row")].map((row) => ({ row, faces: row.children, angle: null }));
    let run = 0;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const scrolled = run > 0 ? -el.getBoundingClientRect().top / run : 0;
      const progress = Math.min(1, Math.max(0, (scrolled - HOLD_FRONT) / TURNING)) * (turning.length + 1);
      turning.forEach((item, i) => {
        const t = Math.min(1, Math.max(0, (progress - i) / 2));
        const eased = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
        const angle = Number((eased * 180).toFixed(1));
        if (angle === item.angle) return;
        item.angle = angle;
        const [front, back] = item.faces;
        front.style.transform = `rotateX(${angle}deg)`;
        back.style.transform = `rotateX(${angle - 180}deg)`;
        item.row.toggleAttribute("data-turned", eased > 0.5);
      });
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const fit = () => {
      const wasStill = el.hasAttribute("data-still");
      const ending = el.getBoundingClientRect().bottom < innerHeight;
      const edge = () => (ending ? el.getBoundingClientRect().bottom : sheet.getBoundingClientRect().top);
      const before = edge();
      el.removeAttribute("data-still");
      const last = sheet.lastElementChild;
      const spills = last.offsetTop + last.offsetHeight > sheet.clientHeight + 1;
      const cut = turning.some(({ faces: [front] }) => front.scrollHeight > front.clientHeight + 1);
      const still = el.toggleAttribute("data-still", spills || cut);
      if (still !== wasStill && before < innerHeight) scrollBy({ top: edge() - before, behavior: "instant" });
      run = getComputedStyle(stage).position === "sticky" ? el.offsetHeight - innerHeight : 0;
      ask();
    };
    fit();
    let fitting = 0;
    const refitOnResize = new ResizeObserver(() => {
      cancelAnimationFrame(fitting);
      fitting = requestAnimationFrame(fit);
    });
    refitOnResize.observe(sheet);
    refitOnResize.observe(sheet.previousElementSibling);
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", fit);
    return () => {
      refitOnResize.disconnect();
      cancelAnimationFrame(fitting);
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", fit);
    };
  }, [shown]);

  return (
    <section className="turn" ref={ref} data-fx='useSheet(db, { key: "id" })'>
      {near && <TeamFeed section={ref} onRows={setRows} />}
      <div className="turn__stage">
        <div className="row turn__intro">
          {children}
          <Link href="/demo">Edit it in the demo</Link>
        </div>
        <div ref={sheetRef} className="turn__sheet" role="table" aria-label="Team Directory, a public Google Sheet">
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
