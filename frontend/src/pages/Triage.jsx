import { useMemo, useState } from "react";
import { ArrowUpDown, ExternalLink, Lock, RotateCcw } from "lucide-react";
import Verdict from "../components/Verdict";
import PageHeader from "../components/shell/PageHeader";
import FilterBar, { applyFilterChips } from "../components/ui/FilterBar";
import ConfirmModal from "../components/ui/ConfirmModal";
import EmptyState from "../components/ui/EmptyState";
import SeverityPill from "../components/ui/SeverityPill";
import { CRIT, ZONES, time } from "../sample";

const FILTER_FIELDS = [
  {
    key: "verdict",
    label: "Verdict",
    options: [
      { value: "critical", label: "Critical" },
      { value: "medium", label: "Medium" },
      { value: "suppressed", label: "Suppressed" },
      { value: "info", label: "Info" },
    ],
  },
  {
    key: "src_zone",
    label: "Source Zone",
    options: Object.entries(ZONES).map(([value, label]) => ({ value, label })),
  },
  {
    key: "dst_zone",
    label: "Target Zone",
    options: Object.entries(ZONES).map(([value, label]) => ({ value, label })),
  },
  { key: "src_ip", label: "Source IP" },
  { key: "dst_ip", label: "Target IP" },
];

export default function Triage({ s, name, open, rollback, isolate }) {
  const [pick, setPick] = useState(null);
  const [all, setAll] = useState(false);
  const [confirmInc, setConfirmInc] = useState(null);
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState([]);
  const [sort, setSort] = useState({ col: "time", dir: "desc" });
  const [checked, setChecked] = useState(() => new Set());

  const filtered = useMemo(() => {
    const base = applyFilterChips(
      s.events,
      chips,
      {
        verdict: (x) => x.verdict,
        src_zone: (x) => x.src_zone,
        dst_zone: (x) => x.dst_zone,
        src_ip: (x) => x.src_ip,
        dst_ip: (x) => x.dst_ip,
      },
      search,
      (x) => `${x.reason} ${x.src_ip} ${x.dst_ip} ${name(x.src_ip)} ${name(x.dst_ip)} ${x.wazuh?.description || ""} ${x.wazuh?.rule_id || ""}`
    );
    return [...base].sort((a, b) => {
      const mul = sort.dir === "asc" ? 1 : -1;
      return String(a[sort.col] || "").localeCompare(String(b[sort.col] || "")) * mul;
    });
  }, [s.events, chips, search, sort, name]);

  const displayed = all ? filtered : filtered.slice(0, 8);
  const e = filtered.find((x) => x.id === pick) || filtered.find((x) => x.verdict === "critical") || filtered[0];
  const inc = s.incidents.find((i) => i.id === e?.incident_id);
  const held = inc?.status === "isolated";
  const can = s.assets.some((a) => a.ip === inc?.src_ip && a.isolatable);
  const earlier = e && inc ? (inc.events || []).filter((x) => x.time < e.time) : [];

  const toggleSort = (col) => {
    setSort((prev) => ({ col, dir: prev.col === col && prev.dir === "desc" ? "asc" : "desc" }));
  };

  const toggleCheck = (id) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const host = (ip, zone) => (
    <>
      <code>{ip}</code> {name(ip) !== ip && <strong>{name(ip)}</strong>}
      <br />
      <span style={{ color: "var(--d)", fontSize: 12 }}>
        {ZONES[zone] ? `${ZONES[zone]}, ${CRIT[zone]}` : "Unregistered device"}
      </span>
    </>
  );

  const trace = e
    ? [
        ["Source", host(e.src_ip, e.src_zone)],
        ["Target", host(e.dst_ip, e.dst_zone)],
        [
          "Earlier activity",
          earlier.length
            ? earlier.map((x, n) => (
                <div key={n}>
                  {x.wazuh?.description} at <code>{time(x.time)}</code>
                </div>
              ))
            : "None linked",
        ],
        [
          "This alert",
          <>
            {e.wazuh?.description}, rule <code>{e.wazuh?.rule_id}</code>, level {e.wazuh?.level}
            {e.replayed && (
              <span className="chip mono" style={{ marginLeft: 6, fontSize: 10.5 }}>
                Replayed
              </span>
            )}
          </>,
        ],
        ["Calendar", e.exam == null ? "Not reported" : e.exam ? "Exam Period" : "Regular semester"],
        [
          "Rule matched",
          <span className="flex flex-wrap items-center gap-2">
            <span>{e.reason}</span>
            <Verdict v={e.verdict} />
          </span>,
        ],
        [
          "Action",
          inc?.audit?.length ? (
            <>
              {inc.audit[inc.audit.length - 1].action} at <code>{time(inc.audit[inc.audit.length - 1].time)}</code>
            </>
          ) : (
            "No action taken"
          ),
        ],
      ]
    : [];

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Triage Queue"
        subtitle="Inspect incoming Wazuh alerts with campus zone context and step-by-step decision traces."
        actions={
          <span className="chip chip-navy mono">
            {s.events.length} alerts · {s.events.filter((x) => x.verdict === "suppressed").length} suppressed
          </span>
        }
      />

      <div className="flex flex-col gap-3" style={{ padding: "16px 20px" }}>
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search reason, IP, host, rule ID..."
          fields={FILTER_FIELDS}
          chips={chips}
          onAddChip={(c) => setChips((prev) => [...prev, c])}
          onRemoveChip={(id) => setChips((prev) => prev.filter((x) => x.id !== id))}
          onClearAll={() => setChips([])}
        />

        {checked.size > 0 && (
          <div className="p-navy flex flex-wrap items-center justify-between gap-2" style={{ padding: "8px 14px" }}>
            <span className="mono" style={{ fontSize: 12 }}>
              {checked.size} alert(s) selected
            </span>
            <div className="flex gap-2">
              <button type="button" className="btn-on-navy" onClick={() => setChecked(new Set())}>
                Clear selection
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-4 items-start">
          <section className="p overflow-x-auto" style={{ flex: 3, minWidth: 300 }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: 34 }}>
                    <input
                      type="checkbox"
                      aria-label="Select visible alerts"
                      checked={displayed.length > 0 && displayed.every((x) => checked.has(x.id))}
                      onChange={(ev) => {
                        if (ev.target.checked) setChecked(new Set(displayed.map((x) => x.id)));
                        else setChecked(new Set());
                      }}
                    />
                  </th>
                  <th>
                    <button type="button" className="btn-ghost" onClick={() => toggleSort("time")} style={{ minHeight: 24, padding: 0 }}>
                      Time <ArrowUpDown size={11} />
                    </button>
                  </th>
                  <th>
                    <button type="button" className="btn-ghost" onClick={() => toggleSort("verdict")} style={{ minHeight: 24, padding: 0 }}>
                      Verdict <ArrowUpDown size={11} />
                    </button>
                  </th>
                  <th>
                    <button type="button" className="btn-ghost" onClick={() => toggleSort("reason")} style={{ minHeight: 24, padding: 0 }}>
                      Activity <ArrowUpDown size={11} />
                    </button>
                  </th>
                  <th>Source → Target</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((x) => (
                  <tr
                    key={x.id}
                    className={"row" + (x.id === e?.id ? " sel" : "")}
                    tabIndex={0}
                    onClick={() => setPick(x.id)}
                    onKeyDown={(k) => k.key === "Enter" && setPick(x.id)}
                  >
                    <td onClick={(ev) => ev.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select alert ${x.id}`}
                        checked={checked.has(x.id)}
                        onChange={() => toggleCheck(x.id)}
                      />
                    </td>
                    <td>
                      <code>{time(x.time)}</code>
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Verdict v={x.verdict} />
                        {x.replayed && (
                          <span className="chip mono" style={{ fontSize: 10 }}>
                            Replayed
                          </span>
                        )}
                      </div>
                    </td>
                    <td>{x.reason}</td>
                    <td>
                      <span style={{ fontWeight: 500 }}>{name(x.src_ip)}</span>{" "}
                      <span style={{ color: "var(--d)" }}>→</span> {name(x.dst_ip)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filtered.length > 8 && (
              <div style={{ padding: 12 }}>
                <button type="button" onClick={() => setAll(!all)}>
                  {all ? "Show fewer" : `Show ${filtered.length - 8} more alerts`}
                </button>
              </div>
            )}
            {!filtered.length && (
              <EmptyState
                title={s.events.length ? "No matching alerts" : "Listening for alerts from Wazuh"}
                description={
                  s.events.length
                    ? "Clear or adjust the active filter chips to view queued alerts."
                    : "Sensor telemetry will stream in here automatically once Wazuh sends an event."
                }
              />
            )}
          </section>

          {e && (
            <aside className="p flex flex-col gap-3" style={{ flex: 2, minWidth: 330, padding: 16 }}>
              <div className="flex flex-wrap items-center gap-2">
                <Verdict v={e.verdict} />
                {held && <SeverityPill value="isolated" />}
              </div>
              <h2 style={{ fontSize: 17, fontWeight: 600, margin: 0 }}>{inc?.title || e.reason}</h2>
              <div>
                <div className="section-label" style={{ marginBottom: 6 }}>
                  Decision Trace
                </div>
                <div>
                  {trace.map(([k, v]) => (
                    <div
                      key={k}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "112px 1fr",
                        gap: 8,
                        padding: "8px 0",
                        borderTop: "1px solid var(--l)",
                      }}
                    >
                      <span style={{ color: "var(--d)", fontSize: 12.5 }}>{k}</span>
                      <div>{v}</div>
                    </div>
                  ))}
                </div>
              </div>

              {inc && (
                <div className="flex flex-wrap gap-2" style={{ borderTop: "1px solid var(--l)", paddingTop: 12 }}>
                  {held ? (
                    <button type="button" onClick={() => rollback(inc)}>
                      <RotateCcw size={14} />
                      1-Click Rollback
                    </button>
                  ) : (
                    <button type="button" className="go" disabled={!can} onClick={() => setConfirmInc(inc)}>
                      <Lock size={14} />
                      {can ? "Isolate Host" : "Unmanaged: act manually"}
                    </button>
                  )}
                  <button type="button" onClick={() => open(inc.id)}>
                    <ExternalLink size={14} />
                    Open incident
                  </button>
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmInc)}
        destructive
        title="Confirm Host Isolation"
        description={
          confirmInc
            ? `Isolate ${name(confirmInc.src_ip)} (${confirmInc.src_ip}) from the campus network? SSH access for CampuShield will stay open so you can roll back.`
            : ""
        }
        confirmLabel="Confirm isolation"
        onCancel={() => setConfirmInc(null)}
        onConfirm={() => {
          isolate(confirmInc);
          setConfirmInc(null);
        }}
      />
    </div>
  );
}
