import { ArrowRight, MapPin, ShieldCheck, ShieldOff } from "lucide-react";
import { getEffectiveDeviceStatus } from "../campusStore";
import { ZONES, time } from "../sample";
import PageHeader from "../components/shell/PageHeader";
import EmptyState from "../components/ui/EmptyState";
import SeverityPill from "../components/ui/SeverityPill";
import { SeverityDonut, Sparkline, TrafficVsThreatsArea, ZoneBarChart } from "../components/ui/MiniCharts";

export default function Overview({ s, catalog, name, onOpenIncident, onShowOnMap, onNavigate }) {
  const activeIncidents = s.incidents.filter((i) => i.status !== "rolled_back");
  const criticalCount = s.incidents.filter((i) => i.severity === "critical").length;
  const suppressedCount = s.events.filter((e) => e.verdict === "suppressed").length;
  const isolatedCount = s.assets.filter((a) => getEffectiveDeviceStatus(a, s.incidents) === "isolated").length;
  const protectedCount = s.assets.filter((a) => a.protected).length;

  // Deterministic lightweight series from live state
  const alertSpark = [3, 5, 4, 7, 6, Math.max(4, s.events.length - 4), s.events.length];
  const incSpark = [0, 1, 1, 2, Math.max(1, activeIncidents.length - 1), activeIncidents.length];
  const supSpark = [2, 3, 5, 7, 9, Math.max(1, suppressedCount - 1), suppressedCount];
  const isoSpark = [0, 0, 1, 1, isolatedCount];

  const sevSegments = [
    { label: "Critical", value: s.events.filter((e) => e.verdict === "critical").length, color: "var(--c)" },
    { label: "Medium", value: s.events.filter((e) => e.verdict === "medium").length, color: "var(--m)" },
    { label: "Suppressed", value: suppressedCount, color: "var(--sev-muted)" },
    { label: "Info", value: s.events.filter((e) => e.verdict === "info").length, color: "var(--chart-ivory-tint)" },
  ];

  const zoneBars = Object.entries(ZONES).map(([key, label]) => {
    const assets = s.assets.filter((a) => a.zone === key).length;
    const threats = s.events.filter(
      (e) => (e.src_zone === key || e.dst_zone === key) && (e.verdict === "critical" || e.verdict === "medium")
    ).length;
    return { label, assets, threats, total: Math.max(1, assets + threats) };
  });

  // Bucket events into 6 chronological slots for area chart
  const sorted = [...s.events].sort((a, b) => String(a.time).localeCompare(String(b.time)));
  const buckets = Array.from({ length: 6 }, (_, i) => {
    const label = `T-${(5 - i) * 5}m`;
    return { label, traffic: 0, threats: 0 };
  });
  sorted.forEach((ev, idx) => {
    const b = Math.min(5, Math.floor((idx / Math.max(1, sorted.length)) * 6));
    buckets[b].traffic += 1;
    if (ev.verdict === "critical" || ev.verdict === "medium") buckets[b].threats += 1;
  });

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Overview Dashboard"
        subtitle="Context-aware university security posture across campus zones, telemetry, and active containment."
        actions={
          <>
            <button type="button" className="btn-on-navy" onClick={() => onNavigate("Telemetry")}>
              Live Telemetry
            </button>
            <button type="button" className="go" onClick={() => onNavigate("Incidents")}>
              Review Incidents
              <ArrowRight size={14} />
            </button>
          </>
        }
      />

      <div className="flex flex-col gap-4" style={{ padding: "16px 20px" }}>
        {/* Dark Navy KPI Strip (counts as part of the 30% navy balance; amber key numbers allowed on navy) */}
        <section className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
          {[
            { label: "Alerts Received", value: s.events.length, sub: `${catalog.buildings.length} buildings`, data: alertSpark, color: "var(--accent-on-dark)" },
            { label: "Active Incidents", value: activeIncidents.length, sub: `${criticalCount} critical`, data: incSpark, color: criticalCount ? "var(--c-on-dark)" : "var(--shell-fg)" },
            { label: "Suppressed Lab Noise", value: suppressedCount, sub: "Logged, no alarm", data: supSpark, color: "var(--sev-muted-on-dark)" },
            { label: "Isolated Hosts", value: isolatedCount, sub: `${protectedCount} allowlisted`, data: isoSpark, color: isolatedCount ? "var(--c-on-dark)" : "var(--o-on-dark)" },
          ].map((kpi) => (
            <div key={kpi.label} className="p-navy flex items-end justify-between gap-3" style={{ padding: "14px 16px" }}>
              <div>
                <div className="section-label-dark">{kpi.label}</div>
                <div className="mono" style={{ fontSize: 28, fontWeight: 700, color: kpi.color, lineHeight: 1.2, marginTop: 4 }}>
                  {kpi.value}
                </div>
                <div style={{ fontSize: 12, color: "var(--shell-muted)", marginTop: 2 }}>{kpi.sub}</div>
              </div>
              <Sparkline data={kpi.data} stroke="var(--accent-on-dark)" />
            </div>
          ))}
        </section>

        {/* Charts row */}
        <section className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))" }}>
          <div className="p flex flex-col gap-3" style={{ padding: 16 }}>
            <div className="flex justify-between items-center">
              <span className="section-label">Alerts by Severity</span>
              <span className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                Rule verdicts
              </span>
            </div>
            <SeverityDonut segments={sevSegments} />
          </div>

          <div className="p flex flex-col gap-3" style={{ padding: 16 }}>
            <div className="flex justify-between items-center">
              <span className="section-label">Assets &amp; Threats by Zone</span>
              <span className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                Navy = assets · Amber = threats
              </span>
            </div>
            <ZoneBarChart bars={zoneBars} />
          </div>
        </section>

        {/* Area chart + Suppressed Noise navy callout */}
        <section className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
          <div className="p flex flex-col gap-2" style={{ padding: 16, gridColumn: "span 1" }}>
            <div className="flex justify-between items-center">
              <span className="section-label">Traffic vs Threats</span>
              <span className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                Academic Mode: {s.exam ? "Exam" : "Normal"}
              </span>
            </div>
            <TrafficVsThreatsArea points={buckets} />
          </div>

          <div className="p-navy flex flex-col justify-between gap-4" style={{ padding: 18 }}>
            <div>
              <div className="section-label-dark flex items-center gap-2">
                <ShieldCheck size={14} style={{ color: "var(--accent-on-dark)" }} />
                Suppressed Lab Noise
              </div>
              <div className="mono" style={{ fontSize: 38, fontWeight: 700, color: "var(--accent-on-dark)", marginTop: 8 }}>
                {suppressedCount}
              </div>
              <p style={{ color: "var(--shell-muted)", margin: "6px 0 0", fontSize: 13 }}>
                Lab-to-lab port scans suppressed automatically as expected coursework instead of paging the SOC.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="chip chip-navy mono">
                <ShieldOff size={12} /> {protectedCount} allowlisted assets
              </span>
              <button type="button" className="btn-on-navy" onClick={() => onNavigate("Triage")}>
                Inspect Queue
              </button>
            </div>
          </div>
        </section>

        {/* Live Incident Feed */}
        <section className="p flex flex-col">
          <div
            className="flex justify-between items-center"
            style={{ padding: "12px 16px", borderBottom: "1px solid var(--l)" }}
          >
            <span className="section-label">Live Incident Feed ({s.incidents.length})</span>
            <button type="button" className="btn-ghost" onClick={() => onNavigate("Incidents")} style={{ fontSize: 12.5 }}>
              View all <ArrowRight size={13} />
            </button>
          </div>
          {s.incidents.length === 0 ? (
            <EmptyState
              title="No escalated incidents"
              description="Normal campus traffic is being monitored. Escalated alerts will appear here automatically."
            />
          ) : (
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>Severity</th>
                    <th>Incident</th>
                    <th>Source → Target</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {s.incidents.slice(0, 6).map((inc) => (
                    <tr key={inc.id} className="row" onClick={() => onOpenIncident(inc.id)}>
                      <td>
                        <SeverityPill value={inc.severity} />
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{inc.title}</div>
                        <div className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                          {inc.audit?.[0]?.time ? time(inc.audit[0].time) : "Active"}
                        </div>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {name(inc.src_ip)} → {name(inc.dst_ip)}
                      </td>
                      <td>
                        <SeverityPill value={inc.status} />
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => onShowOnMap(inc)}
                          style={{ minHeight: 28, fontSize: 12 }}
                        >
                          <MapPin size={12} /> Show on map
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
