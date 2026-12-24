import { useState } from "react";
import { Building2, Lock, MapPin, Pencil, Phone, Plus, RotateCcw, ShieldAlert, ShieldCheck, Trash2, User, X } from "lucide-react";
import { buildGuardBrief, getDeviceIncident, getEffectiveDeviceStatus, getFloorLabel } from "../../campusStore";
import { time, ZONES } from "../../sample";
import { DeviceForm } from "../AssetForms";
import EmptyState from "../ui/EmptyState";
import Verdict from "../Verdict";

export default function CampusDrawer({
  building,
  catalog,
  devices,
  incidents,
  selectedFloor,
  selectedRoomId,
  selectedDeviceId,
  onSelectFloor,
  onSelectRoom,
  onSelectDevice,
  onSaveDevice,
  onRemoveDevice,
  onIsolate,
  onRollback,
  onClose,
}) {
  const [formMode, setFormMode] = useState(null);
  const [confirmDeleteIp, setConfirmDeleteIp] = useState(null);

  if (!building) {
    return (
      <aside className="p flex flex-col gap-3" style={{ width: 390, maxWidth: "100%", padding: 16 }}>
        <div className="flex items-center gap-2">
          <Building2 size={16} />
          <strong>Campus Overview</strong>
        </div>
        <p style={{ color: "var(--d)" }}>
          Click any building on the map (or press Tab to pick a building tag) to inspect its floors, rooms, and devices.
        </p>
        <div style={{ borderTop: "1px solid var(--l)", paddingTop: 12 }}>
          <div className="mono" style={{ fontSize: 11, color: "var(--d)", textTransform: "uppercase" }}>
            Status legend
          </div>
          <ul style={{ marginTop: 8, paddingLeft: 16, display: "flex", flexDirection: "column", gap: 6 }}>
            <li>
              <strong style={{ color: "var(--c)" }}>Pulsing red ring / dome</strong>: Critical alert or isolated host.
            </li>
            <li>
              <strong style={{ color: "var(--m)" }}>Amber ring &amp; arc</strong>: Medium alert or cross-zone probe.
            </li>
            <li>
              <strong style={{ color: "var(--d)" }}>Faint grey ripple</strong>: Suppressed student lab noise.
            </li>
          </ul>
        </div>
      </aside>
    );
  }

  const buildingRooms = catalog.rooms.filter((r) => r.building === building.id);
  const buildingDevices = devices.filter((d) => d.building === building.id);
  const floors = Array.from({ length: building.floors }, (_, idx) => idx + 1);
  const visibleFloors = selectedFloor ? [selectedFloor] : floors;
  const selectedDevice = buildingDevices.find((d) => d.id === selectedDeviceId) || null;

  if (formMode === "add" || (formMode === "edit" && selectedDevice)) {
    const initial =
      formMode === "edit"
        ? selectedDevice
        : {
            building: building.id,
            floor: selectedFloor || 1,
            room: selectedRoomId || buildingRooms.find((r) => r.floor === (selectedFloor || 1))?.id || "",
            zone: building.zone,
            criticality: building.criticality,
          };

    return (
      <aside className="flex flex-col gap-2" style={{ width: 410, maxWidth: "100%", maxHeight: 650, overflowY: "auto" }}>
        <DeviceForm
          initial={initial}
          catalog={catalog}
          onSave={(dev) => {
            onSaveDevice(dev);
            setFormMode(null);
            if (dev.id) onSelectDevice(dev.id);
          }}
          onCancel={() => setFormMode(null)}
        />
      </aside>
    );
  }

  const selectedRoomObj = selectedDevice ? buildingRooms.find((r) => r.id === selectedDevice.room) : null;
  const deviceIncident = selectedDevice ? getDeviceIncident(selectedDevice, incidents) : null;
  const guardBrief = selectedDevice
    ? buildGuardBrief(selectedDevice, deviceIncident, building, selectedRoomObj)
    : null;
  const effStatus = selectedDevice ? getEffectiveDeviceStatus(selectedDevice, incidents) : "online";
  const isIncidentSource = Boolean(deviceIncident && selectedDevice && deviceIncident.src_ip === selectedDevice.ip);
  const isHeld = Boolean(deviceIncident?.status === "isolated" || effStatus === "isolated");
  const canIsolate = Boolean(
    selectedDevice &&
      deviceIncident &&
      isIncidentSource &&
      !selectedDevice.protected &&
      selectedDevice.isolatable &&
      !isHeld
  );
  const allowlistReason = selectedDevice?.protected
    ? selectedDevice.ip === "192.168.50.1" || selectedDevice.ip === "10.10.0.2"
      ? "Protected: shared campus gateway"
      : "Protected: critical university infrastructure"
    : selectedDevice && !selectedDevice.isolatable
      ? "Unmanaged device: block at access point or switch"
      : "";

  return (
    <aside
      className="p flex flex-col gap-3"
      style={{ width: 400, maxWidth: "100%", padding: 16, maxHeight: 640, overflowY: "auto" }}
    >
      <div className="flex justify-between items-start gap-2">
        <div>
          <span className="mono" style={{ fontSize: 11, color: "var(--a)" }}>
            {building.code} · {ZONES[building.zone] || "Perimeter"} ({building.criticality})
          </span>
          <h3 style={{ fontSize: 17, fontWeight: 600, marginTop: 2 }}>{building.name}</h3>
        </div>
        <button aria-label="Close drawer" onClick={onClose} style={{ padding: "0 8px", minHeight: 30 }}>
          <X size={15} />
        </button>
      </div>

      <p style={{ color: "var(--d)" }}>{building.description}</p>

      <div
        className="flex flex-col gap-1"
        style={{ padding: "8px 10px", border: "1px solid var(--l)", borderRadius: 4, fontSize: 12 }}
      >
        <div className="flex items-center gap-2">
          <User size={13} />
          <span>
            <strong>Contact:</strong> {building.responsible}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Phone size={13} />
          <span className="mono" style={{ fontSize: 12 }}>
            {building.phone}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin size={13} />
          <span>
            <strong>Hours:</strong> {building.hours}
          </span>
        </div>
        {building.notes && <div style={{ color: "var(--d)", marginTop: 4 }}>{building.notes}</div>}
      </div>

      {selectedDevice ? (
        <div className="flex flex-col gap-3" style={{ borderTop: "1px solid var(--l)", paddingTop: 12 }}>
          <div className="flex justify-between items-center gap-2">
            <div>
              <strong style={{ fontSize: 15 }}>{selectedDevice.label}</strong>
              <div className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                {selectedDevice.hostname} · {selectedDevice.ip}
              </div>
            </div>
            <button onClick={() => onSelectDevice(null)} style={{ minHeight: 28, padding: "0 8px", fontSize: 12 }}>
              Back to room
            </button>
          </div>

          {/* Guard-friendly Incident / Location Brief */}
          <div
            className="flex flex-col gap-2"
            style={{
              padding: 12,
              border: `1px solid ${deviceIncident ? "var(--c)" : "var(--l)"}`,
              borderRadius: 4,
              background: deviceIncident ? "var(--sel)" : "transparent",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="mono" style={{ fontSize: 10, color: "var(--d)", letterSpacing: "0.06em" }}>
                WHERE
              </span>
              {deviceIncident && <Verdict v={deviceIncident.severity} />}
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>{guardBrief.where}</div>

            <div className="mono" style={{ fontSize: 10, color: "var(--d)", marginTop: 4, letterSpacing: "0.06em" }}>
              WHAT HAPPENED
            </div>
            <div>{guardBrief.what}</div>

            <div className="mono" style={{ fontSize: 10, color: "var(--d)", marginTop: 4, letterSpacing: "0.06em" }}>
              WHAT TO DO
            </div>
            <ol style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 4 }}>
              {guardBrief.steps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>

            {/* Guard Isolate / Rollback Actions */}
            {deviceIncident && (
              <div className="flex flex-col gap-2" style={{ marginTop: 8 }}>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="go flex items-center gap-1"
                    disabled={!canIsolate}
                    onClick={() => onIsolate(deviceIncident)}
                  >
                    <Lock size={13} />
                    Isolate Host
                  </button>
                  <button
                    className="flex items-center gap-1"
                    disabled={!isHeld}
                    onClick={() => onRollback(deviceIncident)}
                  >
                    <RotateCcw size={13} />
                    1-Click Rollback
                  </button>
                </div>

                {(selectedDevice.protected || !selectedDevice.isolatable) && (
                  <div className="mono" style={{ fontSize: 11, color: "var(--m)" }}>
                    {allowlistReason}
                  </div>
                )}

                {deviceIncident.audit?.length > 0 && (
                  <div style={{ borderTop: "1px solid var(--l)", paddingTop: 8, marginTop: 4 }}>
                    <div className="mono" style={{ fontSize: 10, color: "var(--d)", marginBottom: 4 }}>
                      AUDIT TRAIL
                    </div>
                    {deviceIncident.audit.slice(-4).map((entry, idx) => (
                      <div key={idx} style={{ fontSize: 12 }}>
                        <strong>{entry.action}</strong>{" "}
                        <code style={{ color: "var(--d)" }}>{time(entry.time)}</code>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedDevice.photo_url && (
            <img
              src={selectedDevice.photo_url}
              alt={selectedDevice.label}
              style={{
                width: "100%",
                maxHeight: 120,
                objectFit: "cover",
                borderRadius: 4,
                border: "1px solid var(--l)",
              }}
            />
          )}

          <div className="flex flex-col gap-1" style={{ fontSize: 12 }}>
            <div>
              <strong>Type / Status:</strong> {selectedDevice.type} ·{" "}
              <span
                className="mono"
                style={{
                  color:
                    effStatus === "isolated"
                      ? "var(--c)"
                      : selectedDevice.protected
                        ? "var(--a)"
                        : "var(--o)",
                }}
              >
                {effStatus === "isolated" ? "Isolated" : effStatus}
              </span>
              {selectedDevice.protected && " (Allowlisted)"}
            </div>
            <div>
              <strong>MAC / OS:</strong> <code>{selectedDevice.mac || "—"}</code> · {selectedDevice.os || "—"}
            </div>
            <div>
              <strong>Wazuh Agent:</strong> <code>{selectedDevice.wazuh_agent_id || "unmanaged"}</code>
            </div>
            <div>
              <strong>Owner:</strong> {selectedDevice.owner || "—"} ({selectedDevice.phone || "—"})
            </div>
            <div>
              <strong>Last seen:</strong> <code>{selectedDevice.last_seen || "—"}</code>
            </div>
            {selectedDevice.notes && (
              <div style={{ color: "var(--d)" }}>
                <strong>Notes:</strong> {selectedDevice.notes}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2" style={{ borderTop: "1px solid var(--l)", paddingTop: 10 }}>
            <button className="flex items-center gap-1" onClick={() => setFormMode("edit")}>
              <Pencil size={13} />
              Edit device
            </button>
            <button
              className="flex items-center gap-1"
              style={{ color: "var(--c)", borderColor: confirmDeleteIp === selectedDevice.ip ? "var(--c)" : "var(--l)" }}
              onClick={() => {
                if (confirmDeleteIp === selectedDevice.ip) {
                  onRemoveDevice(selectedDevice.ip);
                  setConfirmDeleteIp(null);
                  onSelectDevice(null);
                } else {
                  setConfirmDeleteIp(selectedDevice.ip);
                }
              }}
            >
              <Trash2 size={13} />
              {confirmDeleteIp === selectedDevice.ip ? "Confirm delete" : "Delete"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex justify-between items-center gap-2">
            <div className="flex flex-wrap gap-1">
              <button
                className={!selectedFloor ? "go" : ""}
                style={{ minHeight: 28, padding: "0 9px", fontSize: 12 }}
                onClick={() => onSelectFloor(null)}
              >
                All ({buildingDevices.length})
              </button>
              {floors.map((f) => (
                <button
                  key={f}
                  className={selectedFloor === f ? "go" : ""}
                  style={{ minHeight: 28, padding: "0 9px", fontSize: 12 }}
                  onClick={() => onSelectFloor(selectedFloor === f ? null : f)}
                >
                  {getFloorLabel(building, f).split(" ")[0]}
                </button>
              ))}
            </div>
            <button
              className="flex items-center gap-1"
              style={{ minHeight: 28, padding: "0 9px", fontSize: 12 }}
              onClick={() => setFormMode("add")}
            >
              <Plus size={13} />
              Add device
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {buildingDevices.length === 0 && (
              <EmptyState
                title="No devices in this building"
                description="Use Add device to register workstations, servers, or network gear here."
              />
            )}
            {visibleFloors.map((floorNum) => {
              const floorRooms = buildingRooms.filter((r) => r.floor === floorNum);
              const floorDevices = buildingDevices.filter((d) => Number(d.floor) === floorNum);
              const knownRoomIds = new Set(floorRooms.map((r) => r.id));
              const unroomedDevices = floorDevices.filter((d) => !knownRoomIds.has(d.room));
              const groups = [
                ...floorRooms.map((r) => ({ room: r, list: floorDevices.filter((d) => d.room === r.id) })),
                ...(unroomedDevices.length
                  ? [{ room: { id: "__unassigned", name: "Unassigned room" }, list: unroomedDevices }]
                  : []),
              ];

              return (
                <div key={floorNum} style={{ borderTop: "1px solid var(--l)", paddingTop: 10 }}>
                  <div className="mono" style={{ fontSize: 11, color: "var(--d)", marginBottom: 6 }}>
                    {getFloorLabel(building, floorNum).toUpperCase()}
                  </div>
                  {groups.map(({ room, list }) => {
                    if (selectedRoomId && selectedRoomId !== room.id) return null;
                    return (
                      <div key={room.id} style={{ marginBottom: 8 }}>
                        <button
                          className="text-left"
                          style={{
                            width: "100%",
                            padding: "4px 8px",
                            minHeight: 28,
                            fontSize: 12,
                            fontWeight: 600,
                            borderColor: selectedRoomId === room.id ? "var(--a)" : "var(--l)",
                            background: selectedRoomId === room.id ? "var(--sel)" : "transparent",
                          }}
                          onClick={() =>
                            room.id !== "__unassigned" &&
                            onSelectRoom(selectedRoomId === room.id ? null : room.id)
                          }
                        >
                          {room.name} ({list.length})
                        </button>
                        <div className="flex flex-col gap-1" style={{ marginTop: 4, paddingLeft: 8 }}>
                          {list.map((dev) => {
                            const effStatus = getEffectiveDeviceStatus(dev, incidents);
                            const devInc = getDeviceIncident(dev, incidents);
                            return (
                              <button
                                key={dev.id}
                                className="text-left flex justify-between items-center gap-2"
                                style={{
                                  padding: "6px 10px",
                                  minHeight: 34,
                                  borderColor:
                                    devInc?.status !== "rolled_back" && devInc
                                      ? devInc.severity === "critical"
                                        ? "var(--c)"
                                        : "var(--m)"
                                      : "var(--l)",
                                }}
                                onClick={() => onSelectDevice(dev.id)}
                              >
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 500 }}>{dev.label}</div>
                                  <div className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                                    {dev.ip} · {dev.type}
                                  </div>
                                </div>
                                <span
                                  className="mono flex items-center gap-1"
                                  style={{
                                    fontSize: 11,
                                    color:
                                      effStatus === "isolated"
                                        ? "var(--c)"
                                        : dev.protected
                                          ? "var(--a)"
                                          : "var(--o)",
                                  }}
                                >
                                  {dev.protected ? (
                                    <ShieldCheck size={12} />
                                  ) : effStatus === "isolated" ? (
                                    <ShieldAlert size={12} />
                                  ) : null}
                                  {effStatus === "isolated" ? "Isolated" : effStatus}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </>
      )}
    </aside>
  );
}
