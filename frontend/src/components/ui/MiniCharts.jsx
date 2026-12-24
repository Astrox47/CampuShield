import { Shield, Server, Laptop, Wifi, Building2, Lock } from "lucide-react";

export function Sparkline({ data = [], stroke = "var(--accent)", height = 28, width = 96 }) {
  if (!data.length) return null;
  const max = Math.max(1, ...data);
  const min = Math.min(0, ...data);
  const span = Math.max(1, max - min);
  const pts = data
    .map((v, i) => {
      const x = data.length === 1 ? width / 2 : (i / (data.length - 1)) * width;
      const y = height - 3 - ((v - min) / span) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={pts} />
    </svg>
  );
}

export function SeverityDonut({ segments }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Incidents and alerts by severity">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--surface-subtle)" strokeWidth="18" />
        {segments.map((seg) => {
          const frac = seg.value / total;
          const dash = frac * circumference;
          const dashOffset = -offset;
          offset += dash;
          return (
            <circle
              key={seg.label}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="18"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 70 70)"
            />
          );
        })}
        <text x="70" y="66" textAnchor="middle" fill="var(--i)" style={{ fontSize: 22, fontWeight: 700, fontFamily: "var(--font-mono)" }}>
          {segments.reduce((sum, s) => sum + s.value, 0)}
        </text>
        <text x="70" y="84" textAnchor="middle" fill="var(--d)" style={{ fontSize: 10, letterSpacing: "0.08em", fontFamily: "var(--font-mono)" }}>
          EVENTS
        </text>
      </svg>
      <div className="flex flex-col gap-2">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center gap-2" style={{ fontSize: 12.5 }}>
            <span style={{ width: 9, height: 9, borderRadius: 9999, background: seg.color, display: "inline-block" }} />
            <span style={{ minWidth: 88 }}>{seg.label}</span>
            <strong className="mono">{seg.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ZoneBarChart({ bars }) {
  const max = Math.max(1, ...bars.map((b) => b.total));
  return (
    <div className="flex flex-col gap-3">
      {bars.map((b) => (
        <div key={b.label} className="flex flex-col gap-1">
          <div className="flex justify-between items-center" style={{ fontSize: 12.5 }}>
            <span>{b.label}</span>
            <span className="mono" style={{ color: "var(--d)" }}>
              {b.assets} assets · {b.threats} threats
            </span>
          </div>
          <div style={{ height: 10, borderRadius: 3, background: "var(--surface-subtle)", overflow: "hidden", display: "flex" }}>
            <div style={{ width: `${(b.assets / max) * 100}%`, background: "var(--chart-navy)" }} />
            {b.threats > 0 && (
              <div style={{ width: `${Math.min(100, (b.threats / max) * 100)}%`, background: "var(--chart-amber)" }} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function TrafficVsThreatsArea({ points }) {
  const w = 520;
  const h = 170;
  const padL = 28;
  const padB = 22;
  const padT = 10;
  const innerW = w - padL - 10;
  const innerH = h - padB - padT;
  const max = Math.max(2, ...points.map((p) => p.traffic));

  const xAt = (i) => padL + (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const yAt = (v) => padT + innerH - (v / max) * innerH;

  const trafficLine = points.map((p, i) => `${xAt(i)},${yAt(p.traffic)}`).join(" ");
  const trafficArea = `${padL},${padT + innerH} ${trafficLine} ${xAt(points.length - 1)},${padT + innerH}`;

  const threatLine = points.map((p, i) => `${xAt(i)},${yAt(p.threats)}`).join(" ");
  const threatArea = `${padL},${padT + innerH} ${threatLine} ${xAt(points.length - 1)},${padT + innerH}`;

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", minWidth: 320, height: 170 }} role="img" aria-label="Traffic versus threats over time">
        {[0, 0.5, 1].map((frac) => {
          const y = padT + innerH - frac * innerH;
          return (
            <g key={frac}>
              <line x1={padL} y1={y} x2={w - 10} y2={y} stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fill="var(--d)" style={{ fontSize: 10, fontFamily: "var(--font-mono)" }}>
                {Math.round(max * frac)}
              </text>
            </g>
          );
        })}
        <polygon points={trafficArea} fill="var(--chart-navy)" opacity="0.16" />
        <polyline points={trafficLine} fill="none" stroke="var(--chart-navy)" strokeWidth="2" />
        <polygon points={threatArea} fill="var(--chart-amber)" opacity="0.28" />
        <polyline points={threatLine} fill="none" stroke="var(--chart-amber)" strokeWidth="2.2" />
        {points.map((p, i) => (
          <text
            key={p.label}
            x={xAt(i)}
            y={h - 5}
            textAnchor="middle"
            fill="var(--d)"
            style={{ fontSize: 10, fontFamily: "var(--font-mono)" }}
          >
            {p.label}
          </text>
        ))}
      </svg>
      <div className="flex items-center gap-4" style={{ fontSize: 11.5, marginTop: 4 }}>
        <span className="flex items-center gap-1.5">
          <span style={{ width: 10, height: 3, background: "var(--chart-navy)", display: "inline-block" }} />
          All Telemetry
        </span>
        <span className="flex items-center gap-1.5">
          <span style={{ width: 10, height: 3, background: "var(--chart-amber)", display: "inline-block" }} />
          Escalated Threats
        </span>
      </div>
    </div>
  );
}

export function RelationshipMiniGraph({ srcLabel, srcIp, srcZone, dstLabel, dstIp, dstZone, severity, isolated }) {
  const IconForZone = (z) => {
    if (z === "core") return Server;
    if (z === "admin") return Building2;
    if (z === "wifi") return Wifi;
    return Laptop;
  };
  const SrcIcon = IconForZone(srcZone);
  const DstIcon = IconForZone(dstZone);
  const lineColor = severity === "critical" ? "var(--c)" : "var(--m)";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3" style={{ padding: "12px 10px" }}>
      <div className="p flex items-center gap-2.5" style={{ padding: "10px 12px", minWidth: 165, flex: 1 }}>
        <SrcIcon size={18} style={{ color: "var(--i)", flexShrink: 0 }} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 13 }}>{srcLabel}</div>
          <div className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
            {srcIp} · {srcZone || "unregistered"}
          </div>
        </div>
        {isolated && <Lock size={14} style={{ color: "var(--c)", marginLeft: "auto" }} aria-label="Isolated" />}
      </div>

      <div className="flex flex-col items-center gap-1" style={{ minWidth: 96 }}>
        <span className="mono" style={{ fontSize: 10, color: lineColor, fontWeight: 600 }}>
          {srcIp === dstIp ? "LOCAL EVENT" : "TARGETED"}
        </span>
        <svg width="96" height="16" viewBox="0 0 96 16" aria-hidden="true">
          <line x1="2" y1="8" x2="86" y2="8" stroke={lineColor} strokeWidth="2" strokeDasharray="4 3" />
          <polygon points="84,3 95,8 84,13" fill={lineColor} />
        </svg>
      </div>

      <div className="p flex items-center gap-2.5" style={{ padding: "10px 12px", minWidth: 165, flex: 1 }}>
        <DstIcon size={18} style={{ color: "var(--i)", flexShrink: 0 }} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 13 }}>{dstLabel}</div>
          <div className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
            {dstIp} · {dstZone || "unregistered"}
          </div>
        </div>
        {dstZone === "core" && <Shield size={14} style={{ color: "var(--o)", marginLeft: "auto" }} aria-label="Core server" />}
      </div>
    </div>
  );
}
