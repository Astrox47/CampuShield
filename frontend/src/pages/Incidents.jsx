import { useMemo, useState } from "react";
import { Download, Lock, MapPin, Printer, RotateCcw, ShieldAlert } from "lucide-react";
import Verdict from "../components/Verdict";
import PageHeader from "../components/shell/PageHeader";
import FilterBar, { applyFilterChips } from "../components/ui/FilterBar";
import ConfirmModal from "../components/ui/ConfirmModal";
import EmptyState from "../components/ui/EmptyState";
import Logo from "../components/ui/Logo";
import SeverityPill from "../components/ui/SeverityPill";
import { RelationshipMiniGraph } from "../components/ui/MiniCharts";
import { downloadIncidentTicket } from "../utils/ticketExport";
import { time } from "../sample";

const FILTER_FIELDS = [
  {
    key: "severity",
    label: "Severity",
    options: [
      { value: "critical", label: "Critical" },
      { value: "medium", label: "Medium" },
    ],
  },
  {
    key: "status",
    label: "Status",
    options: [
      { value: "open", label: "Open" },
      { value: "isolated", label: "Isolated" },
      { value: "rolled_back", label: "Rolled back" },
    ],
  },
  { key: "src_ip", label: "Source IP" },
  { key: "dst_ip", label: "Target IP" },
];

export default function Incidents({ s, name, sel, setSel, isolate, rollback, block, onShowOnMap }) {
  const [confirmInc, setConfirmInc] = useState(null);
  const [detailTab, setDetailTab] = useState("Overview");
  const [ip, setIp] = useState("");
  const [msg, setMsg] = useState("");
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState([]);
  const [checked, setChecked] = useState(() => new Set());

  const filtered = useMemo(
    () =>
      applyFilterChips(
        s.incidents,
        chips,
        {
          severity: (x) => x.severity,
          status: (x) => x.status,
          src_ip: (x) => x.src_ip,
          dst_ip: (x) => x.dst_ip,
        },
        search,
        (x) => `${x.title} ${x.src_ip} ${x.dst_ip} ${name(x.src_ip)} ${name(x.dst_ip)} ${x.what}`
      ),
    [s.incidents, chips, search, name]
  );

  const i = filtered.find((x) => x.id === sel) || filtered[0];

  const toggleCheck = (id) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!s.incidents.length) {
    return (
      <div className="flex flex-col">
        <PageHeader title="Actionable Incidents" subtitle="Correlated multi-alert security incidents ready for containment." />
        <div style={{ padding: "24px 20px" }}>
          <div className="p">
            <EmptyState
              title="No incidents yet"
              description="Escalated alerts appear here automatically once correlated by the rule engine."
            />
          </div>
        </div>
      </div>
    );
  }

  const held = i?.status === "isolated";
  const srcAsset = i ? s.assets.find((a) => a.ip === i.src_ip) : null;
  const dstAsset = i ? s.assets.find((a) => a.ip === i.dst_ip) : null;
  const can = Boolean(srcAsset?.isolatable);
  const chain = i
    ? [
        ...(i.events || []).map((e) => ({ at: e.time, label: e.wazuh?.description || e.reason, kind: "Alert" })),
        ...(i.audit || []).map((a) => ({ at: a.time, label: a.action, kind: "Containment" })),
      ].sort((a, b) => String(a.at).localeCompare(String(b.at)))
    : [];

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Actionable Incidents"
        subtitle="Split-pane incident response with plain-language sysadmin translation, attack graph, and rollback."
        actions={
          <span className="chip chip-navy mono">
            {s.incidents.filter((x) => x.status !== "rolled_back").length} active · {s.incidents.length} total
          </span>
        }
      />

      <div className="flex flex-col gap-3" style={{ padding: "16px 20px" }}>
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search incident title, IP, hostname..."
          fields={FILTER_FIELDS}
          chips={chips}
          onAddChip={(c) => setChips((prev) => [...prev, c])}
          onRemoveChip={(id) => setChips((prev) => prev.filter((x) => x.id !== id))}
          onClearAll={() => setChips([])}
        />

        {checked.size > 0 && (
          <div className="p-navy flex flex-wrap items-center justify-between gap-2" style={{ padding: "8px 14px" }}>
            <span className="mono" style={{ fontSize: 12 }}>
              {checked.size} incident(s) selected
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-on-navy"
                onClick={() => {
                  s.incidents
                    .filter((x) => checked.has(x.id) && x.status === "isolated")
                    .forEach((x) => rollback(x));
                  setChecked(new Set());
                }}
              >
                Rollback selected isolated
              </button>
              <button type="button" className="btn-on-navy" onClick={() => setChecked(new Set())}>
                Clear selection
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-4 items-start">
          {/* Left incident list pane */}
          <div className="flex flex-col gap-2" style={{ width: 320, maxWidth: "100%" }}>
            {filtered.map((x) => {
              const selected = i && x.id === i.id;
              return (
                <div
                  key={x.id}
                  className="p flex flex-col gap-2"
                  style={{
                    padding: 12,
                    borderColor: selected ? "var(--accent)" : "var(--l)",
                    boxShadow: selected ? "inset 3px 0 var(--accent)" : "none",
                    background: selected ? "var(--sel)" : "var(--p)",
                  }}
                >
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      aria-label={`Select incident ${x.id}`}
                      checked={checked.has(x.id)}
                      onChange={() => toggleCheck(x.id)}
                      style={{ marginTop: 2 }}
                    />
                    <button
                      type="button"
                      className="btn-ghost text-left flex flex-col items-start gap-1.5 flex-1"
                      style={{ padding: 0, minHeight: 0, border: 0 }}
                      onClick={() => {
                        setSel(x.id);
                        setMsg("");
                      }}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Verdict v={x.severity} />
                        <SeverityPill value={x.status} />
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{x.title}</div>
                      <div className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                        {name(x.src_ip)} → {name(x.dst_ip)}
                      </div>
                    </button>
                  </div>
                  {onShowOnMap && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => onShowOnMap(x)}
                        style={{ minHeight: 26, padding: "0 8px", fontSize: 11.5 }}
                      >
                        <MapPin size={12} /> Show on map
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {!filtered.length && (
              <div className="p">
                <EmptyState title="No matching incidents" description="Adjust search or filter chips to see incidents." />
              </div>
            )}
          </div>

          {/* Right Incident Detail Pane */}
          {i && (
            <div className="flex-1 flex flex-col gap-3" style={{ minWidth: 320 }}>
              <section className="p" style={{ overflow: "hidden" }}>
                {/* Detail Header */}
                <div
                  className="flex flex-col gap-3"
                  style={{ padding: 18, borderBottom: "1px solid var(--l)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityPill value={i.severity} />
                      <SeverityPill value={i.status} />
                      <span className="chip mono">INC-{String(i.id).padStart(4, "0")}</span>
                      {srcAsset?.zone && <span className="chip">{srcAsset.zone}</span>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => downloadIncidentTicket(i, name)}>
                        <Download size={14} /> Export ticket
                      </button>
                      <button type="button" onClick={() => window.print()}>
                        <Printer size={14} /> Print
                      </button>
                      {onShowOnMap && (
                        <button type="button" onClick={() => onShowOnMap(i)}>
                          <MapPin size={14} /> Show on map
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Print header carrying the official CampuShield logo */}
                  <div className="hidden print:flex items-center justify-between" style={{ paddingBottom: 8, borderBottom: "1px solid var(--l)" }}>
                    <Logo variant="full" theme="light" size={32} />
                    <span className="mono" style={{ fontSize: 12 }}>
                      INCIDENT REPORT · INC-{String(i.id).padStart(4, "0")}
                    </span>
                  </div>

                  <h2 style={{ fontSize: 19, fontWeight: 600, margin: 0 }}>{i.title}</h2>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="go"
                      disabled={held || !can}
                      onClick={() => setConfirmInc(i)}
                    >
                      <Lock size={14} />
                      {can ? "Isolate Host" : "Unmanaged: act manually"}
                    </button>
                    <button type="button" disabled={!held} onClick={() => rollback(i)}>
                      <RotateCcw size={14} />
                      1-Click Rollback
                    </button>
                  </div>
                </div>

                {/* OpenCTI Detail Tabs */}
                <div className="tab-bar" role="tablist" aria-label="Incident sections" style={{ padding: "0 12px" }}>
                  {["Overview", "Timeline", "Related events", "Containment and audit trail"].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={detailTab === tab}
                      className={`tab-btn ${detailTab === tab ? "active" : ""}`}
                      onClick={() => setDetailTab(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div style={{ padding: 18 }}>
                  {detailTab === "Overview" && (
                    <div className="flex flex-col gap-4">
                      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                        <div className="p" style={{ padding: 14 }}>
                          <div className="section-label">Plain-language translation</div>
                          {[
                            ["What happened", i.what],
                            ["Campus impact", i.impact],
                            ["What to do", i.action],
                          ].map(([h, v]) => (
                            <div key={h} style={{ marginTop: 10 }}>
                              <strong style={{ fontSize: 13 }}>{h}</strong>
                              <p style={{ margin: "2px 0 0", color: "var(--d)" }}>{v}</p>
                            </div>
                          ))}
                        </div>

                        <div className="p" style={{ padding: 14 }}>
                          <div className="section-label">Details</div>
                          <div className="flex flex-col gap-2" style={{ marginTop: 10, fontSize: 13 }}>
                            {[
                              ["Source Host", `${name(i.src_ip)} (${i.src_ip})`],
                              ["Target Host", `${name(i.dst_ip)} (${i.dst_ip})`],
                              ["Isolation Status", held ? "Isolated" : "Not isolated"],
                              ["Source Managed", can ? "Yes (SSH isolatable)" : srcAsset?.protected ? "Protected / Allowlisted" : "No (Unmanaged)"],
                              ["Linked Events", String((i.events || []).length)],
                            ].map(([k, v]) => (
                              <div
                                key={k}
                                className="flex justify-between gap-2"
                                style={{ borderTop: "1px solid var(--l)", paddingTop: 6 }}
                              >
                                <span style={{ color: "var(--d)" }}>{k}</span>
                                <span className="mono" style={{ fontSize: 12, textAlign: "right" }}>
                                  {v}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="p" style={{ padding: 14 }}>
                        <div className="section-label">Source → Target Relationship</div>
                        <RelationshipMiniGraph
                          srcLabel={name(i.src_ip)}
                          srcIp={i.src_ip}
                          srcZone={srcAsset?.zone}
                          dstLabel={name(i.dst_ip)}
                          dstIp={i.dst_ip}
                          dstZone={dstAsset?.zone}
                          severity={i.severity}
                          isolated={held}
                        />
                      </div>
                    </div>
                  )}

                  {detailTab === "Timeline" && (
                    <div>
                      <div className="section-label" style={{ marginBottom: 12 }}>
                        Attack Chain &amp; Response Timeline
                      </div>
                      <ol style={{ borderLeft: "2px solid var(--l)", margin: 0, paddingLeft: 0, listStyle: "none" }}>
                        {chain.map((entry, idx) => (
                          <li key={idx} style={{ padding: "0 0 14px 16px" }}>
                            <div className="flex flex-wrap items-center gap-2">
                              <strong>{entry.label}</strong>
                              <span className="chip mono" style={{ fontSize: 10 }}>
                                {entry.kind}
                              </span>
                            </div>
                            <div className="mono" style={{ color: "var(--d)", fontSize: 11.5 }}>
                              {time(entry.at)}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {detailTab === "Related events" && (
                    <div className="overflow-x-auto">
                      <table>
                        <thead>
                          <tr>
                            <th>Time</th>
                            <th>Verdict</th>
                            <th>Rule</th>
                            <th>Description</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(i.events || []).map((ev) => (
                            <tr key={ev.id}>
                              <td>
                                <code>{time(ev.time)}</code>
                              </td>
                              <td>
                                <SeverityPill value={ev.verdict} />
                              </td>
                              <td>
                                <code>{ev.wazuh?.rule_id}</code>
                              </td>
                              <td>
                                {ev.wazuh?.description}
                                {ev.replayed && (
                                  <span className="chip mono" style={{ marginLeft: 6, fontSize: 10 }}>
                                    Replayed
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {detailTab === "Containment and audit trail" && (
                    <div className="flex flex-col gap-4">
                      <div>
                        <div className="section-label" style={{ marginBottom: 8 }}>
                          Audit Trail
                        </div>
                        {(i.audit || []).length === 0 ? (
                          <p style={{ color: "var(--d)", margin: 0 }}>No containment actions recorded yet.</p>
                        ) : (
                          <div className="flex flex-col gap-2">
                            {i.audit.map((a, idx) => (
                              <div
                                key={idx}
                                className="flex justify-between items-center"
                                style={{ padding: "8px 10px", border: "1px solid var(--l)", borderRadius: 4 }}
                              >
                                <strong style={{ fontSize: 13 }}>{a.action}</strong>
                                <code style={{ color: "var(--d)" }}>{time(a.time)}</code>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div style={{ borderTop: "1px solid var(--l)", paddingTop: 14 }}>
                        <div className="section-label" style={{ marginBottom: 8 }}>
                          Perimeter Block Check
                        </div>
                        <form
                          className="flex flex-wrap gap-2"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            setMsg(await block(ip));
                          }}
                        >
                          <input
                            className="flex-1"
                            required
                            placeholder="IP address to block (try 192.168.50.1)"
                            value={ip}
                            onChange={(e) => setIp(e.target.value)}
                          />
                          <button type="submit">
                            <ShieldAlert size={14} />
                            Block IP
                          </button>
                        </form>
                        {msg && (
                          <p role="alert" style={{ marginTop: 8, fontWeight: 600 }}>
                            {msg}
                          </p>
                        )}
                      </div>

                      <details className="p" style={{ padding: 12 }}>
                        <summary style={{ cursor: "pointer", fontWeight: 600 }}>Saved firewall rules (nftables)</summary>
                        <pre className="cs-terminal" style={{ whiteSpace: "pre-wrap", padding: 12, marginTop: 10 }}>
                          {i.ruleset || "No snapshot yet."}
                        </pre>
                      </details>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmInc)}
        destructive
        title="Confirm Host Isolation"
        description={
          confirmInc
            ? `Isolate ${name(confirmInc.src_ip)} (${confirmInc.src_ip})? Existing CampuShield SSH access stays open for 1-Click Rollback.`
            : ""
        }
        confirmLabel="Isolate Host"
        onCancel={() => setConfirmInc(null)}
        onConfirm={() => {
          isolate(confirmInc);
          setConfirmInc(null);
        }}
      />
    </div>
  );
}
