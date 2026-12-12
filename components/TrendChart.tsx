// A plain SVG line chart of saved risk results over time. No chart library needed.
type Point = { risk_pct: number; created_at: string };

const fmt = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function TrendChart({ rows }: { rows: Point[] }) {
  const pts = [...rows].reverse();                 // history arrives newest first; chart needs oldest first
  if (pts.length < 2) return null;

  const W = 300, H = 130, L = 30, R = 10, T = 10, B = 22;
  const x = (i: number) => L + (i * (W - L - R)) / (pts.length - 1);
  const y = (v: number) => T + (1 - v / 100) * (H - T - B);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.risk_pct).toFixed(1)}`).join(" ");

  const first = pts[0], last = pts[pts.length - 1], diff = last.risk_pct - first.risk_pct;
  const change = diff === 0 ? "the same as" : `${Math.abs(diff)} point${Math.abs(diff) === 1 ? "" : "s"} ${diff > 0 ? "higher than" : "lower than"}`;
  const summary = `Latest result ${last.risk_pct}%, which is ${change} your first saved result (${first.risk_pct}% on ${fmt(first.created_at)}).`;

  return (
    <div style={{ marginTop: 14 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={"Risk trend. " + summary} style={{ width: "100%", height: "auto", display: "block" }}>
        {[0, 25, 50, 75, 100].map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth="1" />
            <text x={L - 5} y={y(v) + 3} textAnchor="end" fontSize="8" fill="var(--muted)">{v}%</text>
          </g>
        ))}
        <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.risk_pct)} r="3" fill="var(--accent)" />)}
        <text x={L} y={H - 6} fontSize="8" fill="var(--muted)">{fmt(first.created_at)}</text>
        <text x={W - R} y={H - 6} fontSize="8" fill="var(--muted)" textAnchor="end">{fmt(last.created_at)}</text>
      </svg>
      <p className="note" style={{ marginTop: 6 }}>{summary} Each dot is one saved result, spaced evenly.</p>
    </div>
  );
}
