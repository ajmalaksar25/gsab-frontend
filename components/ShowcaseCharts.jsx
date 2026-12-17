
const WIDTH = 640;
const HEIGHT = 340;
const PAD = { top: 28, right: 26, bottom: 46, left: 58 };

const revenue = [
  ["Jan", 18.2],
  ["Feb", 21.4],
  ["Mar", 19.8],
  ["Apr", 26.1],
  ["May", 31.7],
  ["Jun", 29.4],
  ["Jul", 36.8],
  ["Aug", 42.3],
];

const signups = [
  ["Jan", 420],
  ["Feb", 510],
  ["Mar", 468],
  ["Apr", 640],
  ["May", 790],
  ["Jun", 735],
  ["Jul", 910],
  ["Aug", 1040],
];

function scale(data, accessor = (d) => d[1]) {
  const max = Math.max(...data.map(accessor));
  const niceMax = Math.ceil((max * 1.12) / 10) * 10;
  return {
    x(i) {
      return PAD.left + (i / Math.max(1, data.length - 1)) * (WIDTH - PAD.left - PAD.right);
    },
    y(value) {
      return HEIGHT - PAD.bottom - (value / niceMax) * (HEIGHT - PAD.top - PAD.bottom);
    },
    max: niceMax,
  };
}

function Grid({ yScale, format }) {
  return [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const value = yScale.max * ratio;
    const y = yScale.y(value);
    return (
      <g key={ratio}>
        <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y} className="chart__grid" />
        <text x={PAD.left - 12} y={y + 4} textAnchor="end" className="chart__tick">
          {format(value)}
        </text>
      </g>
    );
  });
}

export function RevenueChart() {
  const yScale = scale(revenue);
  const points = revenue.map(([, value], i) => [yScale.x(i), yScale.y(value)]);
  const line = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${points.at(-1)[0].toFixed(1)},${HEIGHT - PAD.bottom} L${points[0][0].toFixed(1)},${HEIGHT - PAD.bottom} Z`;

  return (
    <svg className="chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-labelledby="revenue-chart-title revenue-chart-desc">
      <title id="revenue-chart-title">Monthly revenue read from a Google Sheet</title>
      <desc id="revenue-chart-desc">Revenue rises from 18.2 thousand in January to 42.3 thousand in August.</desc>
      <defs>
        <linearGradient id="revenue-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--emerald)" stopOpacity="0.24" />
          <stop offset="100%" stopColor="var(--emerald)" stopOpacity="0.025" />
        </linearGradient>
      </defs>
      <Grid yScale={yScale} format={(v) => `$${Math.round(v)}k`} />
      <path d={area} fill="url(#revenue-fill)" />
      <path d={line} fill="none" className="chart__line" />
      {points.map(([x, y], i) => (
        <g key={revenue[i][0]}>
          <circle cx={x} cy={y} r="4.5" className="chart__point" />
          <text x={x} y={HEIGHT - 20} textAnchor="middle" className="chart__tick">
            {revenue[i][0]}
          </text>
        </g>
      ))}
      <text x={PAD.left} y={18} className="chart__label">
        revenue / month
      </text>
    </svg>
  );
}

export function SignupsChart() {
  const yScale = scale(signups);
  const innerWidth = WIDTH - PAD.left - PAD.right;
  const step = innerWidth / signups.length;
  const barWidth = Math.min(44, step * 0.58);

  return (
    <svg className="chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-labelledby="signups-chart-title signups-chart-desc">
      <title id="signups-chart-title">Signups by month read from a Google Sheet</title>
      <desc id="signups-chart-desc">Monthly signups rise from 420 in January to 1,040 in August.</desc>
      <Grid yScale={yScale} format={(v) => `${Math.round(v)}`} />
      {signups.map(([month, value], i) => {
        const x = PAD.left + i * step + (step - barWidth) / 2;
        const y = yScale.y(value);
        const h = HEIGHT - PAD.bottom - y;
        const hot = i === signups.length - 1;
        return (
          <g key={month}>
            <rect x={x} y={y} width={barWidth} height={h} rx="7" className={`chart__bar${hot ? " chart__bar--hot" : ""}`} />
            <text x={x + barWidth / 2} y={y - 8} textAnchor="middle" className="chart__value">
              {value.toLocaleString("en-US")}
            </text>
            <text x={x + barWidth / 2} y={HEIGHT - 20} textAnchor="middle" className="chart__tick">
              {month}
            </text>
          </g>
        );
      })}
      <text x={PAD.left} y={18} className="chart__label">
        new signups / month
      </text>
    </svg>
  );
}
