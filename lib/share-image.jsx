import { ImageResponse } from "next/og";

import { cellsPath, layoutCells } from "./cells";
import { JS_VERSION, PY_VERSION, SITE_URL } from "./links";
import { size } from "./page-meta";

// The front and back colours of DESIGN.md as hex, because the image renderer cannot read OKLCH.
const FRONT = "#f8fafc";
const GRID = "#dfe4ec";
const INK = "#131728";
const BACK = "#ff6536";
const COLOURS = { code: [BACK, "#a83312"], people: ["#1b4fe4", "#152f8f"] };

const COLS = 77;
const ROWS = 30;
const UNIT = size.width / COLS;
const LAYERS = 9;

const home = [
  { text: "A DATABASE", x: 2, y: 3, by: "code" },
  { text: "YOUR WHOLE", x: 18, y: 12, by: "people" },
  { text: "TEAM CAN EDIT.", x: 2, y: 21, by: "people" },
];
const docs = [
  { text: "GSAB", x: 2, y: 3, by: "code" },
  { text: "DOCS", x: 30, y: 3, by: "people" },
];
const grid =
  Array.from({ length: COLS + 1 }, (_, x) => `M${x} 0V${ROWS}`).join("") +
  Array.from({ length: ROWS + 1 }, (_, y) => `M0 ${y}H${COLS}`).join("");

export function shareImage(title) {
  const cells = layoutCells(title ? docs : home);
  const paths = Object.keys(COLOURS).map((by) => [by, cellsPath(cells.filter((c) => c.by === by))]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: FRONT }}>
        <svg width={size.width} height={ROWS * UNIT} viewBox={`0 0 ${COLS} ${ROWS}`}>
          <path d={grid} stroke={GRID} strokeWidth="0.07" fill="none" />
          {Array.from({ length: LAYERS }, (_, i) => {
            const down = LAYERS - 1 - i;
            const scale = 1 - down * 0.0022;
            const move = `translate(${(COLS / 2) * (1 - scale)} ${ROWS * 1.5 * (1 - scale)}) scale(${scale})`;
            return paths.map(([by, d]) => (
              <path key={`${by}-${i}`} d={d} transform={move} fill={COLOURS[by][down ? 1 : 0]} />
            ));
          })}
        </svg>
        {title && (
          <div
            style={{
              position: "absolute",
              top: 186,
              left: 32,
              right: 32,
              height: 260,
              display: "flex",
              alignItems: "center",
              color: INK,
              fontSize: title.length > 20 ? 68 : 104,
              fontWeight: 700,
              lineHeight: 1.05,
            }}
          >
            {title}
          </div>
        )}
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 32px",
            background: BACK,
            color: INK,
            fontSize: 30,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="52" height="52" viewBox="0 0 24 24">
              <path d="M2 2h20v12l-8 8H2z" fill={FRONT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
              <path d="M22 14h-8v8z" fill={BACK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>GSAB</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div style={{ display: "flex" }}>pip install gsab · npm install gsab-js</div>
            <div style={{ display: "flex", fontSize: 24 }}>
              {new URL(SITE_URL).host} · Python {PY_VERSION}, JavaScript {JS_VERSION}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
