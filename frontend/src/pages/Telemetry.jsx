import { useMemo, useState } from "react";
import { Download, Pause, Play } from "lucide-react";
import PageHeader from "../components/shell/PageHeader";
import EmptyState from "../components/ui/EmptyState";
import FilterBar, { applyFilterChips } from "../components/ui/FilterBar";
import SeverityPill from "../components/ui/SeverityPill";
import { ZONES, time } from "../sample";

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
  { key: "rule_id", label: "Rule ID" },
  {
    key: "src_zone",
    label: "Source Zone",
    options: Object.entries(ZONES).map(([value, label]) => ({ value, label })),
  },
];

export default function Telemetry({ s, name }) {
  const [paused, setPaused] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState([]);

  const sourceEvents = paused && snapshot ? snapshot : s.events;

  const filtered = useMemo(
    () =>
      applyFilterChips(
        sourceEvents,
        chips,
        {
          verdict: (e) => e.verdict,
          rule_id: (e) => e.wazuh?.rule_id || "",
          src_zone: (e) => e.src_zone || "",
        },
        search,
        (e) => `${e.src_ip} ${e.dst_ip} ${e.reason} ${e.wazuh?.rule_id || ""} ${e.wazuh?.description || ""}`
      ),
    [sourceEvents, chips, search]
  );

  const togglePause = () => {
    if (!paused) {
      setSnapshot(s.events);
      setPaused(true);
    } else {
      setSnapshot(null);
      setPaused(false);
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "campushield-telemetry.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Live Raw Telemetry"
        subtitle="Real-time Wazuh sensor event stream in monospace log view. Active response stays disabled on Wazuh."
        actions={
          <>
            <button type="button" className="btn-on-navy" onClick={exportJson}>
              <Download size={14} /> Export JSON
            </button>
            <button type="button" className={paused ? "go" : "btn-on-navy"} onClick={togglePause}>
              {paused ? <Play size={14} /> : <Pause size={14} />}
              {paused ? "Resume stream" : "Pause display"}
            </button>
          </>
        }
      />

      <div className="flex flex-col gap-3" style={{ padding: "16px 20px" }}>
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Grep IP, rule ID, reason, description..."
          fields={FILTER_FIELDS}
          chips={chips}
          onAddChip={(c) => setChips((prev) => [...prev, c])}
          onRemoveChip={(id) => setChips((prev) => prev.filter((x) => x.id !== id))}
          onClearAll={() => setChips([])}
        />

        {/* Navy terminal-style raw telemetry panel */}
        <section className="cs-terminal" style={{ overflow: "hidden" }}>
          <div
            className="flex items-center justify-between gap-2"
            style={{
              padding: "9px 14px",
              background: "var(--shell-bg)",
              borderBottom: "1px solid var(--shell-border)",
            }}
          >
            <span className="section-label-dark">
              wazuh-events.jsonl — {filtered.length} line(s) {paused ? "(DISPLAY PAUSED)" : "(LIVE)"}
            </span>
            <span style={{ color: "var(--accent-on-dark)", fontSize: 11 }}>
              Click any line to expand JSON
            </span>
          </div>

          <div style={{ maxHeight: 540, overflowY: "auto" }}>
            {filtered.length === 0 ? (
              <div style={{ color: "var(--shell-muted)" }}>
                <EmptyState
                  title="Waiting for telemetry events"
                  description="Incoming Wazuh raw alerts will stream here in real time."
                />
              </div>
            ) : (
              filtered.map((ev) => {
                const open = expandedId === ev.id;
                return (
                  <div key={ev.id} style={{ borderBottom: "1px solid var(--shell-border)" }}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(open ? null : ev.id)}
                      className="text-left"
                      style={{
                        width: "100%",
                        justifyContent: "flex-start",
                        gap: 12,
                        padding: "8px 14px",
                        border: 0,
                        borderRadius: 0,
                        background: open ? "var(--shell-raised)" : "transparent",
                        color: "var(--shell-fg)",
                        fontSize: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <span style={{ color: "var(--shell-muted)", minWidth: 68 }}>{time(ev.time)}</span>
                      <SeverityPill value={ev.verdict} onDark />
                      <span style={{ color: "var(--accent-on-dark)", minWidth: 82 }}>
                        rule:{ev.wazuh?.rule_id || "—"}
                      </span>
                      <span>
                        {ev.src_ip} ({name(ev.src_ip)}) → {ev.dst_ip} ({name(ev.dst_ip)})
                      </span>
                      <span style={{ color: "var(--shell-muted)" }}>| {ev.reason}</span>
                      {ev.replayed && (
                        <span className="chip chip-navy" style={{ fontSize: 10 }}>
                          REPLAYED
                        </span>
                      )}
                    </button>
                    {open && (
                      <pre
                        style={{
                          margin: 0,
                          padding: "10px 16px 14px",
                          background: "var(--shell-bg)",
                          color: "var(--shell-fg)",
                          overflowX: "auto",
                          borderTop: "1px solid var(--shell-border)",
                        }}
                      >
                        {JSON.stringify(ev, null, 2)}
                      </pre>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
