import { useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Building2,
  Camera,
  Download,
  Laptop,
  Map,
  MapPin,
  MonitorSmartphone,
  Network,
  Plus,
  Printer,
  RotateCcw,
  Server,
  Shield,
  ShieldCheck,
  Table,
  Trash2,
  Upload,
  Wifi,
} from "lucide-react";
import { exportDevicesCsv, getEffectiveDeviceStatus, getFloorLabel } from "../campusStore";
import { BuildingForm, DeviceForm, RoomForm } from "../components/AssetForms";
import CampusMap from "../components/map/CampusMap";
import PageHeader from "../components/shell/PageHeader";
import ConfirmModal from "../components/ui/ConfirmModal";
import EmptyState from "../components/ui/EmptyState";
import FabButton from "../components/ui/FabButton";
import FilterBar, { applyFilterChips } from "../components/ui/FilterBar";
import SeverityPill from "../components/ui/SeverityPill";
import SlideOverDrawer from "../components/ui/SlideOverDrawer";
import { ZONES, time } from "../sample";

const TYPE_ICON = {
  server: Server,
  workstation: Laptop,
  switch: Network,
  firewall: Shield,
  "access point": Wifi,
  printer: Printer,
  camera: Camera,
  kiosk: MonitorSmartphone,
};

const DEVICE_FILTER_FIELDS = [
  {
    key: "zone",
    label: "Zone",
    options: Object.entries(ZONES).map(([value, label]) => ({ value, label })),
  },
  {
    key: "type",
    label: "Type",
    options: ["workstation", "server", "switch", "firewall", "access point", "printer", "camera", "kiosk"].map((t) => ({
      value: t,
      label: t,
    })),
  },
  {
    key: "status",
    label: "Status",
    options: [
      { value: "online", label: "Online" },
      { value: "offline", label: "Offline" },
      { value: "isolated", label: "Isolated" },
    ],
  },
  {
    key: "protected",
    label: "Protected",
    options: [
      { value: "yes", label: "Yes (Allowlisted)" },
      { value: "no", label: "No" },
    ],
  },
];

export default function Assets({
  s,
  catalog,
  dark,
  assetsMode,
  setAssetsMode,
  mapFocus,
  onClearMapFocus,
  onLocateDevice,
  onIsolate,
  onRollback,
  onSimulate,
  save,
  remove,
  saveBuilding,
  removeBuilding,
  saveRoom,
  removeRoom,
  onImportCampus,
  onResetSeed,
}) {
  const [crudTab, setCrudTab] = useState("Devices");
  const [drawerForm, setDrawerForm] = useState(null); // { kind: "device"|"building"|"room", initial }
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [detailTab, setDetailTab] = useState("Overview");
  const [confirmRemove, setConfirmRemove] = useState(null); // { kind, id, label }
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState([]);
  const [sort, setSort] = useState({ col: "ip", dir: "asc" });
  const [checkedIps, setCheckedIps] = useState(() => new Set());
  const [importMsg, setImportMsg] = useState("");
  const fileRef = useRef();

  const downloadFile = (content, filename, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      onImportCampus(parsed);
      setImportMsg(`Imported ${file.name}.`);
    } catch {
      setImportMsg("Invalid JSON file.");
    }
    e.target.value = "";
  };

  const filteredDevices = useMemo(() => {
    const base = applyFilterChips(
      s.assets,
      chips,
      {
        zone: (a) => a.zone,
        type: (a) => a.type || "workstation",
        status: (a) => getEffectiveDeviceStatus(a, s.incidents),
        protected: (a) => (a.protected ? "yes" : "no"),
      },
      search,
      (a) => `${a.ip} ${a.label} ${a.hostname} ${a.type} ${a.owner} ${a.zone}`
    );
    return [...base].sort((a, b) => {
      const mul = sort.dir === "asc" ? 1 : -1;
      const va = sort.col === "status" ? getEffectiveDeviceStatus(a, s.incidents) : a[sort.col] || "";
      const vb = sort.col === "status" ? getEffectiveDeviceStatus(b, s.incidents) : b[sort.col] || "";
      return String(va).localeCompare(String(vb)) * mul;
    });
  }, [s.assets, s.incidents, chips, search, sort]);

  const toggleSort = (col) => {
    setSort((prev) => ({ col, dir: prev.col === col && prev.dir === "asc" ? "desc" : "asc" }));
  };

  const toggleIp = (ip) => {
    setCheckedIps((prev) => {
      const next = new Set(prev);
      if (next.has(ip)) next.delete(ip);
      else next.add(ip);
      return next;
    });
  };

  const openAddDrawer = () => {
    if (crudTab === "Buildings") setDrawerForm({ kind: "building", initial: null });
    else if (crudTab === "Rooms") setDrawerForm({ kind: "room", initial: null });
    else setDrawerForm({ kind: "device", initial: {} });
  };

  const activeDeviceEvents = selectedDevice
    ? s.events.filter((e) => e.src_ip === selectedDevice.ip || e.dst_ip === selectedDevice.ip)
    : [];
  const activeDeviceIncidents = selectedDevice
    ? s.incidents.filter((i) => i.src_ip === selectedDevice.ip || i.dst_ip === selectedDevice.ip)
    : [];

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Campus Assets"
        subtitle={`${s.assets.length} devices · ${catalog.buildings.length} buildings · ${catalog.rooms.length} rooms mapped across campus zones.`}
        actions={
          <div className="flex gap-1.5" role="tablist" aria-label="Assets view">
            <button
              type="button"
              role="tab"
              aria-selected={assetsMode === "Table"}
              className={assetsMode === "Table" ? "go" : "btn-on-navy"}
              onClick={() => setAssetsMode("Table")}
            >
              <Table size={14} /> Table
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={assetsMode === "Map"}
              className={assetsMode === "Map" ? "go" : "btn-on-navy"}
              onClick={() => setAssetsMode("Map")}
            >
              <Map size={14} /> Map
            </button>
          </div>
        }
      />

      <div className="flex flex-col gap-3" style={{ padding: "16px 20px" }}>
        {assetsMode === "Map" ? (
          <CampusMap
            s={s}
            catalog={catalog}
            dark={dark}
            mapFocus={mapFocus}
            onClearMapFocus={onClearMapFocus}
            onSaveDevice={save}
            onRemoveDevice={remove}
            onIsolate={onIsolate}
            onRollback={onRollback}
            onSimulate={onSimulate}
            onFallbackToTable={() => setAssetsMode("Table")}
          />
        ) : (
          <>
            {/* Sub-navigation + Import / Export toolbar */}
            <div className="p flex flex-wrap justify-between items-center gap-2" style={{ padding: "0 12px" }}>
              <div className="tab-bar" style={{ borderBottom: 0 }}>
                {["Devices", "Buildings", "Rooms"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`tab-btn ${crudTab === tab ? "active" : ""}`}
                    onClick={() => {
                      setCrudTab(tab);
                      setConfirmRemove(null);
                    }}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2" style={{ padding: "6px 0" }}>
                <button
                  type="button"
                  style={{ minHeight: 30, fontSize: 12 }}
                  onClick={() =>
                    downloadFile(
                      JSON.stringify({ ...catalog, devices: s.assets }, null, 2),
                      "campushield-assets.json",
                      "application/json"
                    )
                  }
                >
                  <Download size={13} /> Export JSON
                </button>
                <button
                  type="button"
                  style={{ minHeight: 30, fontSize: 12 }}
                  onClick={() => downloadFile(exportDevicesCsv(s.assets), "campushield-devices.csv", "text/csv")}
                >
                  <Download size={13} /> Export CSV
                </button>
                <button type="button" style={{ minHeight: 30, fontSize: 12 }} onClick={() => fileRef.current?.click()}>
                  <Upload size={13} /> Import JSON
                </button>
                <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={handleImportFile} />
                <button type="button" style={{ minHeight: 30, fontSize: 12 }} onClick={onResetSeed}>
                  <RotateCcw size={13} /> Restore seed
                </button>
              </div>
            </div>

            {importMsg && (
              <div className="p flex justify-between items-center" style={{ padding: "8px 12px" }}>
                <span>{importMsg}</span>
                <button type="button" onClick={() => setImportMsg("")} style={{ minHeight: 26, padding: "0 8px" }}>
                  Dismiss
                </button>
              </div>
            )}

            {crudTab === "Devices" && (
              <>
                <FilterBar
                  search={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search IP, hostname, label, owner..."
                  fields={DEVICE_FILTER_FIELDS}
                  chips={chips}
                  onAddChip={(c) => setChips((prev) => [...prev, c])}
                  onRemoveChip={(id) => setChips((prev) => prev.filter((x) => x.id !== id))}
                  onClearAll={() => setChips([])}
                  rightSlot={
                    <button type="button" className="go" onClick={openAddDrawer}>
                      <Plus size={14} /> Add asset
                    </button>
                  }
                />

                {checkedIps.size > 0 && (
                  <div className="p-navy flex flex-wrap items-center justify-between gap-2" style={{ padding: "8px 14px" }}>
                    <span className="mono" style={{ fontSize: 12 }}>
                      {checkedIps.size} device(s) selected
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn-on-navy"
                        onClick={() => {
                          const subset = s.assets.filter((a) => checkedIps.has(a.ip));
                          downloadFile(exportDevicesCsv(subset), "campushield-selected-devices.csv", "text/csv");
                        }}
                      >
                        <Download size={13} /> Export selected
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => {
                          checkedIps.forEach((ip) => remove(ip));
                          setCheckedIps(new Set());
                        }}
                      >
                        <Trash2 size={13} /> Delete selected
                      </button>
                      <button type="button" className="btn-on-navy" onClick={() => setCheckedIps(new Set())}>
                        Clear
                      </button>
                    </div>
                  </div>
                )}

                <div className="p overflow-x-auto">
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: 34 }}>
                          <input
                            type="checkbox"
                            aria-label="Select all filtered devices"
                            checked={filteredDevices.length > 0 && filteredDevices.every((a) => checkedIps.has(a.ip))}
                            onChange={(e) => {
                              if (e.target.checked) setCheckedIps(new Set(filteredDevices.map((a) => a.ip)));
                              else setCheckedIps(new Set());
                            }}
                          />
                        </th>
                        <th>
                          <button type="button" className="btn-ghost" onClick={() => toggleSort("ip")} style={{ minHeight: 24, padding: 0 }}>
                            Address <ArrowUpDown size={11} />
                          </button>
                        </th>
                        <th>
                          <button type="button" className="btn-ghost" onClick={() => toggleSort("label")} style={{ minHeight: 24, padding: 0 }}>
                            Device <ArrowUpDown size={11} />
                          </button>
                        </th>
                        <th>
                          <button type="button" className="btn-ghost" onClick={() => toggleSort("type")} style={{ minHeight: 24, padding: 0 }}>
                            Entity Type <ArrowUpDown size={11} />
                          </button>
                        </th>
                        <th>Location</th>
                        <th>
                          <button type="button" className="btn-ghost" onClick={() => toggleSort("zone")} style={{ minHeight: 24, padding: 0 }}>
                            Zone <ArrowUpDown size={11} />
                          </button>
                        </th>
                        <th>
                          <button type="button" className="btn-ghost" onClick={() => toggleSort("status")} style={{ minHeight: 24, padding: 0 }}>
                            Status <ArrowUpDown size={11} />
                          </button>
                        </th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDevices.map((a) => {
                        const b = catalog.buildings.find((x) => x.id === a.building);
                        const r = catalog.rooms.find((x) => x.id === a.room);
                        const effStatus = getEffectiveDeviceStatus(a, s.incidents);
                        const Icon = TYPE_ICON[a.type] || Laptop;
                        return (
                          <tr
                            key={a.ip}
                            className="row"
                            onClick={() => {
                              setSelectedDevice(a);
                              setDetailTab("Overview");
                            }}
                          >
                            <td onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                aria-label={`Select ${a.label}`}
                                checked={checkedIps.has(a.ip)}
                                onChange={() => toggleIp(a.ip)}
                              />
                            </td>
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
                              <span className="chip">
                                <Icon size={12} aria-hidden="true" />
                                {a.type || "workstation"}
                              </span>
                            </td>
                            <td style={{ color: "var(--d)", fontSize: 12.5 }}>
                              {b ? `${b.code} · ${getFloorLabel(b, a.floor)}${r ? ` · ${r.name}` : ""}` : "Unmapped"}
                            </td>
                            <td>
                              <span className="chip">{ZONES[a.zone]}</span>
                            </td>
                            <td>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <SeverityPill value={effStatus} />
                                {a.protected && (
                                  <span className="chip" title="Allowlisted — never blocked or isolated">
                                    <ShieldCheck size={11} style={{ color: "var(--o)" }} />
                                    Allowlisted
                                  </span>
                                )}
                              </div>
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <div className="flex flex-wrap gap-1.5">
                                {b && (
                                  <button type="button" onClick={() => onLocateDevice(a)} style={{ minHeight: 28, fontSize: 12 }}>
                                    <MapPin size={12} /> Map
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setDrawerForm({ kind: "device", initial: a })}
                                  style={{ minHeight: 28, fontSize: 12 }}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn-danger-outline"
                                  onClick={() => setConfirmRemove({ kind: "device", id: a.ip, label: a.label })}
                                  style={{ minHeight: 28, fontSize: 12 }}
                                >
                                  Remove
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {!filteredDevices.length && (
                    <EmptyState
                      title="No devices found"
                      description="Add campus devices or clear your search/filter chips to view registered assets."
                    />
                  )}
                </div>
              </>
            )}

            {crudTab === "Buildings" && (
              <div className="p overflow-x-auto">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Building</th>
                      <th>Zone</th>
                      <th>Floors</th>
                      <th>Responsible</th>
                      <th>Hours</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {catalog.buildings.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <code>{b.code}</code>
                        </td>
                        <td>
                          <span className="flex items-center gap-2" style={{ fontWeight: 600 }}>
                            <Building2 size={14} /> {b.name}
                          </span>
                        </td>
                        <td>
                          <span className="chip">{ZONES[b.zone]}</span>
                        </td>
                        <td>{b.floors}</td>
                        <td>
                          {b.responsible} <span style={{ color: "var(--d)" }}>{b.phone}</span>
                        </td>
                        <td>{b.hours}</td>
                        <td>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDrawerForm({ kind: "building", initial: b })}
                              style={{ minHeight: 28, fontSize: 12 }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn-danger-outline"
                              onClick={() => setConfirmRemove({ kind: "building", id: b.id, label: b.name })}
                              style={{ minHeight: 28, fontSize: 12 }}
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {crudTab === "Rooms" && (
              <div className="p overflow-x-auto">
                <table>
                  <thead>
                    <tr>
                      <th>Building</th>
                      <th>Floor</th>
                      <th>Room</th>
                      <th>Purpose</th>
                      <th>Notes</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {catalog.rooms.map((r) => {
                      const b = catalog.buildings.find((x) => x.id === r.building);
                      return (
                        <tr key={r.id}>
                          <td>
                            <code>{b?.code || r.building}</code>
                          </td>
                          <td>{getFloorLabel(b, r.floor)}</td>
                          <td style={{ fontWeight: 600 }}>{r.name}</td>
                          <td>{r.purpose}</td>
                          <td style={{ color: "var(--d)" }}>{r.notes}</td>
                          <td>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDrawerForm({ kind: "room", initial: r })}
                                style={{ minHeight: 28, fontSize: 12 }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn-danger-outline"
                                onClick={() => setConfirmRemove({ kind: "room", id: r.id, label: r.name })}
                                style={{ minHeight: 28, fontSize: 12 }}
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <FabButton
              label={`Add ${crudTab === "Buildings" ? "building" : crudTab === "Rooms" ? "room" : "asset"}`}
              onClick={openAddDrawer}
            />
          </>
        )}
      </div>

      {/* Add / Edit Slide-Over Drawer */}
      <SlideOverDrawer
        open={Boolean(drawerForm)}
        title={
          drawerForm?.kind === "building"
            ? drawerForm.initial
              ? "Edit Building"
              : "Add Building"
            : drawerForm?.kind === "room"
              ? drawerForm.initial
                ? "Edit Room"
                : "Add Room"
              : drawerForm?.initial?.ip
                ? `Edit Asset (${drawerForm.initial.ip})`
                : "Add Asset"
        }
        subtitle="Changes persist automatically to the backend or local demo storage."
        onClose={() => setDrawerForm(null)}
      >
        {drawerForm?.kind === "device" && (
          <DeviceForm
            initial={drawerForm.initial}
            catalog={catalog}
            onSave={(dev) => {
              save(dev);
              setDrawerForm(null);
            }}
            onCancel={() => setDrawerForm(null)}
          />
        )}
        {drawerForm?.kind === "building" && (
          <BuildingForm
            initial={drawerForm.initial}
            onSave={(b) => {
              saveBuilding(b);
              setDrawerForm(null);
            }}
            onCancel={() => setDrawerForm(null)}
          />
        )}
        {drawerForm?.kind === "room" && (
          <RoomForm
            initial={drawerForm.initial}
            buildings={catalog.buildings}
            onSave={(r) => {
              saveRoom(r);
              setDrawerForm(null);
            }}
            onCancel={() => setDrawerForm(null)}
          />
        )}
      </SlideOverDrawer>

      {/* Asset Detail Slide-Over Drawer */}
      <SlideOverDrawer
        open={Boolean(selectedDevice)}
        title={selectedDevice?.label || "Asset"}
        subtitle={selectedDevice ? `${selectedDevice.hostname} · ${selectedDevice.ip}` : ""}
        onClose={() => setSelectedDevice(null)}
      >
        {selectedDevice && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityPill value={getEffectiveDeviceStatus(selectedDevice, s.incidents)} />
              <span className="chip">{ZONES[selectedDevice.zone]}</span>
              <span className="chip">{selectedDevice.type}</span>
              {selectedDevice.protected && (
                <span className="chip">
                  <ShieldCheck size={12} style={{ color: "var(--o)" }} /> Allowlisted
                </span>
              )}
            </div>

            <div className="tab-bar">
              {["Overview", "Related events", "Containment and audit trail"].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`tab-btn ${detailTab === t ? "active" : ""}`}
                  onClick={() => setDetailTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>

            {detailTab === "Overview" && (
              <div className="p flex flex-col gap-2" style={{ padding: 14 }}>
                <div className="section-label">Details</div>
                {[
                  ["IP Address", selectedDevice.ip],
                  ["MAC Address", selectedDevice.mac || "—"],
                  ["Operating System", selectedDevice.os || "—"],
                  ["Wazuh Agent ID", selectedDevice.wazuh_agent_id || "unmanaged"],
                  ["Owner / Office", `${selectedDevice.owner || "—"} ${selectedDevice.phone ? `(${selectedDevice.phone})` : ""}`],
                  ["Physical Hint", selectedDevice.physical_hint || "—"],
                  ["Guard Instructions", selectedDevice.guard_instructions || "—"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2" style={{ borderTop: "1px solid var(--l)", paddingTop: 6, fontSize: 12.5 }}>
                    <span style={{ color: "var(--d)" }}>{k}</span>
                    <span className="mono" style={{ textAlign: "right" }}>
                      {v}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {detailTab === "Related events" && (
              <div className="flex flex-col gap-2">
                {activeDeviceEvents.length === 0 ? (
                  <div className="p" style={{ padding: 16, color: "var(--d)" }}>
                    No Wazuh alerts recorded for this device.
                  </div>
                ) : (
                  activeDeviceEvents.map((ev) => (
                    <div key={ev.id} className="p flex justify-between items-center gap-2" style={{ padding: 10 }}>
                      <div>
                        <div style={{ fontWeight: 500 }}>{ev.reason}</div>
                        <div className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                          {time(ev.time)} · rule {ev.wazuh?.rule_id}
                        </div>
                      </div>
                      <SeverityPill value={ev.verdict} />
                    </div>
                  ))
                )}
              </div>
            )}

            {detailTab === "Containment and audit trail" && (
              <div className="flex flex-col gap-2">
                {activeDeviceIncidents.length === 0 ? (
                  <div className="p" style={{ padding: 16, color: "var(--d)" }}>
                    No containment history for this device.
                  </div>
                ) : (
                  activeDeviceIncidents.map((inc) => (
                    <div key={inc.id} className="p flex flex-col gap-2" style={{ padding: 12 }}>
                      <div className="flex justify-between items-center gap-2">
                        <strong style={{ fontSize: 13 }}>{inc.title}</strong>
                        <SeverityPill value={inc.status} />
                      </div>
                      {(inc.audit || []).map((a, idx) => (
                        <div key={idx} className="mono" style={{ fontSize: 11.5, color: "var(--d)" }}>
                          {time(a.time)} — {a.action}
                        </div>
                      ))}
                    </div>
                  ))
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2" style={{ marginTop: 8 }}>
              {selectedDevice.building && (
                <button
                  type="button"
                  className="go"
                  onClick={() => {
                    onLocateDevice(selectedDevice);
                    setSelectedDevice(null);
                  }}
                >
                  <MapPin size={14} /> Show on map
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setDrawerForm({ kind: "device", initial: selectedDevice });
                  setSelectedDevice(null);
                }}
              >
                Edit
              </button>
              <button
                type="button"
                className="btn-danger-outline"
                onClick={() => {
                  setConfirmRemove({ kind: "device", id: selectedDevice.ip, label: selectedDevice.label });
                  setSelectedDevice(null);
                }}
              >
                Remove
              </button>
            </div>
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmModal
        open={Boolean(confirmRemove)}
        destructive
        title="Confirm Removal"
        description={
          confirmRemove ? `Remove "${confirmRemove.label}" from the campus asset registry?` : ""
        }
        confirmLabel="Remove"
        onCancel={() => setConfirmRemove(null)}
        onConfirm={() => {
          if (confirmRemove.kind === "device") remove(confirmRemove.id);
          if (confirmRemove.kind === "building") removeBuilding(confirmRemove.id);
          if (confirmRemove.kind === "room") removeRoom(confirmRemove.id);
          setConfirmRemove(null);
        }}
      />
    </div>
  );
}
