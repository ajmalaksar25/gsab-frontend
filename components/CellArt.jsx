"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

import { cellsPath, columnLetter, layoutCells } from "../lib/cells";
import { whileMotionAllowed } from "../lib/motion";

const DEPTH = 8;
const AUTHORS = ["code", "people", "you"];
const NAMES = { code: "app.py", people: "Ada" };
const TRAVEL = 300;
const STEP = 45;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The one letter each author retypes, column by column. */
function letterOf(cells, by) {
  const letters = [...new Set(cells.filter((c) => c.by === by).map((c) => c.letter))];
  const letter = letters[Math.floor(letters.length * 0.6)];
  return cells.filter((c) => c.letter === letter).sort((a, b) => a.x - b.x || a.y - b.y);
}

export default function CellArt({ lines, cols, rows, layers = 9, className = "", park = null, children }) {
  const id = useId().replace(/:/g, "");
  const initial = useMemo(() => layoutCells(lines), [lines]);
  const own = useMemo(() => ({ code: letterOf(initial, "code"), people: letterOf(initial, "people") }), [initial]);
  const [cells, setCells] = useState(initial);
  const [hover, setHover] = useState(null);
  const [turn, setTurn] = useState(null);
  const shown = turn ? cells.filter((c) => !turn.untyped.includes(c)) : cells;
  const ref = useRef(null);
  const endTurns = useRef(null);
  const paint = useRef(null);
  const touched = useRef(false);

  useEffect(() => {
    const el = ref.current;
    let frame = 0;
    let px = 0.5;
    const look = (gone) => {
      el.style.setProperty("--vx", `${(cols * (0.2 + px * 0.6)).toFixed(2)}px`);
      el.style.setProperty("--vy", `${(rows * (1.5 - gone * 1.1)).toFixed(2)}px`);
      el.style.setProperty("--lift", ((0.06 + gone * 0.24) / rows).toFixed(5));
    };
    const draw = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      if (!box.width || box.bottom < 0) return;
      look(Math.min(1, Math.max(0, scrollY / (box.height + 200))));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const move = (event) => {
      if (event.pointerType !== "mouse") return;
      px = event.clientX / innerWidth;
      ask();
    };
    return whileMotionAllowed(() => {
      draw();
      addEventListener("scroll", ask, { passive: true });
      addEventListener("resize", ask);
      addEventListener("pointermove", move, { passive: true });
      return () => {
        cancelAnimationFrame(frame);
        frame = 0;
        px = 0.5;
        look(0);
        removeEventListener("scroll", ask);
        removeEventListener("resize", ask);
        removeEventListener("pointermove", move);
      };
    });
  }, [cols, rows]);

  useEffect(() => {
    if (!park || !ref.current.getBoundingClientRect().width) return undefined;
    return whileMotionAllowed(() => {
      let over = false;
      const end = () => {
        over = true;
        setTurn(null);
      };
      endTurns.current = end;
      (async () => {
        await wait(1200);
        for (const by of ["code", "people"]) {
          const letter = own[by];
          for (let i = -1; i < letter.length; i += 1) {
            if (document.hidden) end();
            if (over) return;
            const { x, y } = letter[Math.max(i, 0)];
            setTurn({ by, x: x + 1, y: y + 1, typing: i >= 0, untyped: i < 0 ? [] : letter.slice(i + 1) });
            await wait(i < 0 ? TRAVEL : STEP);
          }
          if (over) return;
          setTurn(null);
          await wait(TRAVEL);
        }
      })();
      return end;
    });
  }, [park, own]);

  const cellAt = (event) => {
    const box = ref.current.getBoundingClientRect();
    return {
      x: Math.floor(((event.clientX - box.left) / box.width) * cols),
      y: Math.floor(((event.clientY - box.top) / box.height) * rows),
    };
  };
  const set = ({ x, y }, on) => {
    endTurns.current?.();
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
            <path key={by} id={`${id}-${by}`} d={cellsPath(shown.filter((c) => c.by === by))} />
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
    [cells, turn?.untyped, id, layers],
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
        touched.current = event.pointerType !== "mouse";
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        const cell = cellAt(event);
        paint.current = !shown.some((c) => c.x === cell.x && c.y === cell.y);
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
        // Touch fills on tap, so a finger that scrolls never paints. Safari calls that click a mouse.
        if (!touched.current) return;
        const cell = cellAt(event);
        set(cell, !shown.some((c) => c.x === cell.x && c.y === cell.y));
      }}
    >
      <svg viewBox={`0 0 ${cols} ${rows}`} focusable="false">
        {letters}
        {hover && <rect className="cellart__hover" x={hover.x} y={hover.y} width="0.93" height="0.93" />}
      </svg>
      {children}
      {park &&
        ["code", "people"].map((by) => {
          const at = turn?.by === by ? turn : park[by];
          const reach = Math.max(park[by].x, own[by].at(-1).x);
          return (
            <span
              key={by}
              className={`cursor cursor--${by}${reach > cols * 0.8 ? " cursor--flip" : ""}`}
              data-typing={at.typing || undefined}
              style={{ transform: `translate(${(at.x / cols) * 100}cqw, ${(at.y / cols) * 100}cqw)` }}
            >
              <svg viewBox="0 0 16 18">
                <path d="M1 1v14l4-3.6L7.6 17l2.6-1.2L7.7 10.300h5.600z" />
              </svg>
              <b>{NAMES[by]}</b>
            </span>
          );
        })}
    </div>
  );
}
