"use client";

/** A smooth line through the points, as in the overview mock: soft purple stroke over a faint fill, one marked point. */
export function WaveChart({ values, labels, mark }: { values: number[]; labels: string[]; mark: number }) {
  const W = 330;
  const H = 150;
  const pad = 14;
  const max = Math.max(...values) * 1.1;
  const min = Math.min(...values) * 0.8;
  const x = (i: number) => pad + (i * (W - pad * 2)) / (values.length - 1);
  const y = (v: number) => H - 22 - ((v - min) / (max - min)) * (H - 50);
  const pts = values.map((v, i) => [x(i), y(v)] as const);
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    const mx = (px + cx) / 2;
    d += ` C ${mx} ${py}, ${mx} ${cy}, ${cx} ${cy}`;
  }
  const area = `${d} L ${pts[pts.length - 1][0]} ${H - 16} L ${pts[0][0]} ${H - 16} Z`;
  const [mx, my] = pts[mark];
  const change = Math.round(((values[mark] - values[Math.max(0, mark - 1)]) / values[Math.max(0, mark - 1)]) * 100);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Spending over the last months">
      <defs>
        <linearGradient id="fillg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#8f57f5" stopOpacity=".22" /><stop offset="1" stopColor="#8f57f5" stopOpacity="0" /></linearGradient>
      </defs>
      <path d={area} fill="url(#fillg)" />
      <path d={d} fill="none" stroke="#8f57f5" strokeWidth="3.2" strokeLinecap="round" />
      <line x1={mx} x2={mx} y1={my + 8} y2={H - 18} stroke="#d9c9ff" strokeWidth="26" strokeLinecap="round" opacity=".45" />
      <circle cx={mx} cy={my} r="6.5" fill="#fff" stroke="#8f57f5" strokeWidth="3" />
      <g transform={`translate(${mx - 24} ${my + 18})`}>
        <rect width="48" height="22" rx="8" fill="#fff" stroke="#e5dbff" />
        <text x="24" y="15" textAnchor="middle" fontSize="11" fontWeight="600" fill="#6a2fcb">{change >= 0 ? "+" : ""}{change}%</text>
      </g>
      {labels.map((l, i) => <text key={l} x={x(i)} y={H - 2} textAnchor="middle" fontSize="10" fill="#9a97b0">{l}</text>)}
    </svg>
  );
}

export function Meter({ value, max, tone = "#8f57f5" }: { value: number; max: number; tone?: string }) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: tone }} />
    </div>
  );
}
