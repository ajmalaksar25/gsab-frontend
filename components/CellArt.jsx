"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

import { cellsPath, columnLetter, layoutCells } from "../lib/cells";

const DEPTH = 8;
const AUTHORS = ["code", "people", "you"];
const NAMES = { code: "app.py", people: "Ada" };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Words built out of spreadsheet cells. The cells have height: the sides point at a vanishing
 *  point that follows the scroll and the pointer. Clicking a cell fills or clears it. */
export default function CellArt({ lines, cols, rows, layers = 9, className = "", park = null, children }) {
  const id = useId().replace(/:/g, "");
  const initial = useMemo(() => layoutCells(lines), [lines]);
  const [cells, setCells] = useState(initial);
  const [hover, setHover] = useState(null);
  const [at, setAt] = useState(park);
  const ref = useRef(null);
  const paint = useRef(null);

  // Vanishing point: scroll moves it up the page, the pointer pulls it sideways.
  useEffect(() => {
    const el = ref.current;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let frame = 0;
    let px = 0.5;
    const draw = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      if (!box.width || box.bottom < 0) return;
      const gone = Math.min(1, Math.max(0, scrollY / (box.height + 200)));
      el.style.setProperty("--vx", `${(cols * (0.2 + px * 0.6)).toFixed(2)}px`);
      el.style.setProperty("--vy", `${(rows * (1.5 - gone * 1.1)).toFixed(2)}px`);
      el.style.setProperty("--lift", ((0.06 + gone * 0.24) / rows).toFixed(5));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const move = (event) => {
      if (event.pointerType !== "mouse") return;
      px = event.clientX / innerWidth;
      ask();
    };
    draw();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      removeEventListener("pointermove", move);
    };
  }, [cols, rows]);

  // Each author retypes one letter shortly after load, then both cursors rest.
  useEffect(() => {
    if (!park || matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    if (!ref.current.getBoundingClientRect().width) return undefined;
    let stopped = false;
    const retype = async (by) => {
      const letters = [...new Set(initial.filter((c) => c.by === by).map((c) => c.letter))];
      const letter = letters[Math.floor(letters.length * 0.6)];
      const own = initial.filter((c) => c.letter === letter).sort((a, b) => a.x - b.x || a.y - b.y);
      const go = ({ x, y }) => setAt((now) => ({ ...now, [by]: { x: x + 1, y: y + 1 } }));
      go(own[0]);
      await wait(500);
      if (stopped) return;
      setCells((now) => now.filter((c) => c.letter !== letter));
      for (const cell of own) {
        await wait(45);
        if (stopped) return;
        go(cell);
        setCells((now) => [...now, cell]);
      }
      setAt((now) => ({ ...now, [by]: park[by] }));
    };
    (async () => {
      await wait(1200);
      if (!stopped) await retype("code");
      if (!stopped) await retype("people");
    })();
    return () => {
      stopped = true;
    };
  }, [park, initial]);

  const cellAt = (event) => {
    const box = ref.current.getBoundingClientRect();
    return {
      x: Math.floor(((event.clientX - box.left) / box.width) * cols),
      y: Math.floor(((event.clientY - box.top) / box.height) * rows),
    };
  };
  const set = ({ x, y }, on) => {
    setCells((now) => {
      const rest = now.filter((c) => c.x !== x || c.y !== y);
      return on ? [...rest, { x, y, by: "you", letter: -1 }] : rest;
    });
    const cell = `${columnLetter(x)}${y + 1}`;
    const code = on
      ? `await db.upsert({"cell": "${cell}", "by": "you"})`
      : `await db.delete({"cell": "${cell}"})`;
    dispatchEvent(new CustomEvent("gsab-fx", { detail: { cell, code } }));
  };

  const letters = useMemo(
    () => (
      <>
        <defs>
          {AUTHORS.map((by) => (
            <path key={by} id={`${id}-${by}`} d={cellsPath(cells.filter((c) => c.by === by))} />
          ))}
        </defs>
        {Array.from({ length: layers }, (_, i) => (
          <g key={i} className={i === layers - 1 ? undefined : "cellart__side"} style={{ "--down": ((layers - 1 - i) * DEPTH) / (layers - 1) }}>
            {AUTHORS.map((by) => (
              <use key={by} href={`#${id}-${by}`} className={`by-${by}`} />
            ))}
          </g>
        ))}
      </>
    ),
    [cells, id, layers],
  );

  return (
    <div
      ref={ref}
      className={`cellart ${className}`}
      style={{ aspectRatio: `${cols} / ${rows}`, "--cols": cols, "--lift": 0.06 / rows, "--vx": `${cols / 2}px`, "--vy": `${rows * 1.5}px` }}
      aria-hidden="true"
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const cell = cellAt(event);
        if (cell.x === hover?.x && cell.y === hover?.y) return;
        setHover(cell);
        if (paint.current !== null) set(cell, paint.current);
      }}
      onPointerDown={(event) => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        const cell = cellAt(event);
        paint.current = !cells.some((c) => c.x === cell.x && c.y === cell.y);
        set(cell, paint.current);
      }}
      onPointerUp={() => {
        paint.current = null;
      }}
      onPointerLeave={() => {
        paint.current = null;
        setHover(null);
      }}
      onClick={(event) => {
        // Touch: fill on tap, so a finger that scrolls never paints.
        if (event.nativeEvent.pointerType === "mouse") return;
        const cell = cellAt(event);
        set(cell, !cells.some((c) => c.x === cell.x && c.y === cell.y));
      }}
    >
      <svg viewBox={`0 0 ${cols} ${rows}`} focusable="false">
        {letters}
        {hover && <rect className="cellart__hover" x={hover.x} y={hover.y} width="0.93" height="0.93" />}
      </svg>
      {children}
      {park &&
        ["code", "people"].map((by) => (
          <span
            key={by}
            className={`cursor cursor--${by}${at[by].x > cols * 0.8 ? " cursor--flip" : ""}`}
            style={{ transform: `translate(${(at[by].x / cols) * 100}cqw, ${(at[by].y / cols) * 100}cqw)` }}
          >
            <svg viewBox="0 0 16 18">
              <path d="M1 1v14l4-3.6L7.6 17l2.6-1.2L7.7 10.300h5.600z" />
            </svg>
            <b>{NAMES[by]}</b>
          </span>
        ))}
    </div>
  );
}
