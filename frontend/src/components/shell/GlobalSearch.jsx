import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Building2, Search, Server, X } from "lucide-react";
import SeverityPill from "../ui/SeverityPill";

export default function GlobalSearch({ open, onClose, incidents, assets, buildings, onJump }) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = ["Overview", "Triage", "Incidents", "Assets", "Safeguards", "Telemetry", "Settings"]
      .filter((p) => !q || p.toLowerCase().includes(q))
      .map((p) => ({ kind: "page", id: p, title: p, sub: "Go to page" }));

    const incs = incidents
      .filter((i) => !q || `${i.title} ${i.src_ip} ${i.dst_ip} ${i.severity}`.toLowerCase().includes(q))
      .slice(0, 5)
      .map((i) => ({ kind: "incident", id: i.id, title: i.title, sub: `${i.src_ip} → ${i.dst_ip}`, severity: i.severity }));

    const devs = assets
      .filter((a) => !q || `${a.label} ${a.hostname} ${a.ip} ${a.zone}`.toLowerCase().includes(q))
      .slice(0, 6)
      .map((a) => ({ kind: "asset", id: a.id || a.ip, raw: a, title: a.label, sub: `${a.ip} · ${a.zone}` }));

    const bldgs = buildings
      .filter((b) => q && `${b.name} ${b.code}`.toLowerCase().includes(q))
      .slice(0, 4)
      .map((b) => ({ kind: "building", id: b.id, title: b.name, sub: `${b.code} · ${b.zone}` }));

    return [...incs, ...devs, ...bldgs, ...(q ? pages : pages.slice(0, 4))];
  }, [query, incidents, assets, buildings]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 75,
        background: "var(--shadow-overlay)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: 72,
      }}
      onClick={onClose}
    >
      <div
        className="p flex flex-col"
        style={{ width: "min(560px, 94vw)", overflow: "hidden" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-2"
          style={{
            padding: "10px 14px",
            background: "var(--shell-bg)",
            color: "var(--shell-fg)",
            borderBottom: "1px solid var(--shell-border)",
          }}
        >
          <Search size={16} style={{ color: "var(--accent-on-dark)" }} />
          <input
            autoFocus
            aria-label="Search CampuShield"
            placeholder="Search incidents, device IPs, buildings, or pages..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              background: "transparent",
              color: "var(--shell-fg)",
              border: 0,
              outline: "none",
            }}
          />
          <button
            type="button"
            className="btn-on-navy"
            aria-label="Close search"
            onClick={onClose}
            style={{ minHeight: 28, padding: "0 6px" }}
          >
            <X size={14} />
          </button>
        </div>

        <div className="flex flex-col" style={{ maxHeight: 360, overflowY: "auto", padding: 8 }}>
          {results.length === 0 ? (
            <div style={{ padding: 20, textAlign: "center", color: "var(--d)" }}>No matches found.</div>
          ) : (
            results.map((r) => (
              <button
                key={`${r.kind}-${r.id}`}
                type="button"
                className="btn-ghost flex items-center justify-between gap-2 text-left"
                style={{ width: "100%", padding: "8px 10px" }}
                onClick={() => {
                  onJump(r);
                  onClose();
                }}
              >
                <div className="flex items-center gap-2.5" style={{ minWidth: 0 }}>
                  {r.kind === "incident" && <AlertTriangle size={14} style={{ color: "var(--c)" }} />}
                  {r.kind === "asset" && <Server size={14} style={{ color: "var(--i)" }} />}
                  {r.kind === "building" && <Building2 size={14} style={{ color: "var(--i)" }} />}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{r.title}</div>
                    <div className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                      {r.sub}
                    </div>
                  </div>
                </div>
                {r.severity ? (
                  <SeverityPill value={r.severity} />
                ) : (
                  <span className="section-label">{r.kind}</span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
