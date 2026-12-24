import { useMemo, useState } from "react";
import { Plus, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { DeviceForm } from "../components/AssetForms";
import PageHeader from "../components/shell/PageHeader";
import ConfirmModal from "../components/ui/ConfirmModal";
import EmptyState from "../components/ui/EmptyState";
import FabButton from "../components/ui/FabButton";
import FilterBar, { applyFilterChips } from "../components/ui/FilterBar";
import SeverityPill from "../components/ui/SeverityPill";
import SlideOverDrawer from "../components/ui/SlideOverDrawer";
import { ZONES } from "../sample";

const FILTER_FIELDS = [
  {
    key: "zone",
    label: "Zone",
    options: Object.entries(ZONES).map(([value, label]) => ({ value, label })),
  },
  {
    key: "policy",
    label: "Policy",
    options: [
      { value: "allowlisted", label: "Allowlisted" },
      { value: "unmanaged", label: "Unmanaged (manual block)" },
    ],
  },
];

export default function Safeguards({ s, catalog, save, remove, block }) {
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState([]);
  const [ipCheck, setIpCheck] = useState("");
  const [blockMsg, setBlockMsg] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(null);

  const policyAssets = useMemo(
    () =>
      s.assets
        .filter((a) => a.protected || !a.isolatable)
        .map((a) => ({ ...a, policy: a.protected ? "allowlisted" : "unmanaged" })),
    [s.assets]
  );

  const filtered = useMemo(
    () =>
      applyFilterChips(
        policyAssets,
        chips,
        {
          zone: (a) => a.zone,
          policy: (a) => a.policy,
        },
        search,
        (a) => `${a.ip} ${a.label} ${a.hostname} ${a.zone} ${a.policy}`
      ),
    [policyAssets, chips, search]
  );

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Safeguards & Allowlist"
        subtitle="Protect shared NAT gateways, core servers, and network infrastructure from accidental isolation or blocking."
        actions={
          <button type="button" className="go" onClick={() => setDrawerOpen(true)}>
            <Plus size={14} /> Add allowlist entry
          </button>
        }
      />

      <div className="flex flex-col gap-4" style={{ padding: "16px 20px" }}>
        {/* Blocklist / safety test form calling existing block() */}
        <section className="p flex flex-col gap-2" style={{ padding: 16 }}>
          <div className="section-label">Safety Gate — Block IP Check</div>
          <p style={{ margin: 0, color: "var(--d)", fontSize: 13 }}>
            Test an IP against the allowlist safeguard (e.g. <code>192.168.50.1</code> NAT gateway).
          </p>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setBlockMsg(await block(ipCheck.trim()));
            }}
          >
            <input
              required
              className="flex-1"
              style={{ minWidth: 220 }}
              placeholder="IP address or CIDR to verify (e.g. 192.168.50.1)"
              value={ipCheck}
              onChange={(e) => setIpCheck(e.target.value)}
            />
            <button type="submit" className="go">
              <ShieldAlert size={14} /> Check &amp; Block IP
            </button>
          </form>
          {blockMsg && (
            <div role="alert" className="p-navy" style={{ padding: "10px 12px", marginTop: 4 }}>
              {blockMsg}
            </div>
          )}
        </section>

        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search allowlisted or unmanaged assets..."
          fields={FILTER_FIELDS}
          chips={chips}
          onAddChip={(c) => setChips((prev) => [...prev, c])}
          onRemoveChip={(id) => setChips((prev) => prev.filter((x) => x.id !== id))}
          onClearAll={() => setChips([])}
        />

        <section className="p overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Address</th>
                <th>Device</th>
                <th>Zone</th>
                <th>Policy</th>
                <th>Isolation</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.ip}>
                  <td>
                    <code>{a.ip}</code>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{a.label}</div>
                    <div className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                      {a.hostname}
                    </div>
                  </td>
                  <td>
                    <span className="chip">{ZONES[a.zone]}</span>
                  </td>
                  <td>
                    {a.protected ? (
                      <span className="chip">
                        <ShieldCheck size={12} style={{ color: "var(--o)" }} /> Allowlisted
                      </span>
                    ) : (
                      <span className="chip">Unmanaged (Manual AP/Switch block)</span>
                    )}
                  </td>
                  <td>
                    <SeverityPill value={a.protected ? "online" : "info"} label={a.protected ? "Never blocked" : "Manual only"} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-danger-outline"
                      style={{ minHeight: 28, fontSize: 12 }}
                      onClick={() => setConfirmRemove(a)}
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <EmptyState
              title="No safeguard entries"
              description="Add allowlisted infrastructure or clear the active filter chips."
            />
          )}
        </section>
      </div>

      <FabButton label="Add allowlist entry" onClick={() => setDrawerOpen(true)} />

      <SlideOverDrawer
        open={drawerOpen}
        title="Add Allowlist Entry"
        subtitle="Devices marked Protected are refused by automated isolation and /block."
        onClose={() => setDrawerOpen(false)}
      >
        <DeviceForm
          initial={{ protected: true, isolatable: false, zone: "core", criticality: "critical" }}
          catalog={catalog}
          onSave={(dev) => {
            save({ ...dev, protected: true, isolatable: false });
            setDrawerOpen(false);
          }}
          onCancel={() => setDrawerOpen(false)}
        />
      </SlideOverDrawer>

      <ConfirmModal
        open={Boolean(confirmRemove)}
        destructive
        title="Remove Safeguard Entry"
        description={
          confirmRemove ? `Remove ${confirmRemove.label} (${confirmRemove.ip}) from the registry?` : ""
        }
        confirmLabel="Remove"
        onCancel={() => setConfirmRemove(null)}
        onConfirm={() => {
          remove(confirmRemove.ip);
          setConfirmRemove(null);
        }}
      />
    </div>
  );
}
