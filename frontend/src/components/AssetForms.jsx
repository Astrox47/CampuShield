import { useState } from "react";
import { CRITICALITY_BY_ZONE, DEVICE_TYPES, getFloorLabel, isValidIpOrCidr } from "../campusStore";
import { BLANK, ZONES } from "../sample";

export function DeviceForm({ initial, catalog, onSave, onCancel }) {
  const [f, setF] = useState(() => ({ ...BLANK, ...initial }));
  const [err, setErr] = useState("");

  const set = (k, v) => setF((prev) => ({ ...prev, [k]: v }));

  const selectedBuilding = catalog.buildings.find((b) => b.id === f.building) || null;
  const maxFloors = selectedBuilding ? selectedBuilding.floors : 6;
  const roomsForFloor = catalog.rooms.filter(
    (r) => r.building === f.building && Number(r.floor) === Number(f.floor)
  );

  const handleBuildingChange = (buildingId) => {
    const b = catalog.buildings.find((x) => x.id === buildingId);
    const nextFloor = 1;
    const firstRoom = catalog.rooms.find((r) => r.building === buildingId && r.floor === nextFloor);
    setF((prev) => ({
      ...prev,
      building: buildingId,
      floor: nextFloor,
      room: firstRoom ? firstRoom.id : "",
      zone: b ? b.zone : prev.zone,
      criticality: b ? b.criticality : prev.criticality,
    }));
  };

  const handleFloorChange = (floorNum) => {
    const floorVal = Number(floorNum) || 1;
    const firstRoom = catalog.rooms.find(
      (r) => r.building === f.building && Number(r.floor) === floorVal
    );
    setF((prev) => ({
      ...prev,
      floor: floorVal,
      room: firstRoom ? firstRoom.id : "",
    }));
  };

  const submit = (e) => {
    e.preventDefault();
    if (!isValidIpOrCidr(f.ip)) {
      setErr("Enter a valid IPv4 address or CIDR (e.g. 10.10.10.24 or 10.10.30.0/24).");
      return;
    }
    if (!f.label.trim()) {
      setErr("Device name is required.");
      return;
    }
    setErr("");
    onSave({
      ...f,
      ip: f.ip.trim(),
      label: f.label.trim(),
      hostname: (f.hostname || f.label).trim().toLowerCase().replace(/[^a-z0-9.-]+/g, "-"),
      isolatable: f.protected ? false : Boolean(f.isolatable),
    });
  };

  return (
    <form className="p flex flex-col gap-3" style={{ padding: 16 }} onSubmit={submit}>
      <div className="flex justify-between items-center">
        <strong>{initial?.ip ? `Edit device (${initial.ip})` : "Add campus device"}</strong>
        {onCancel && (
          <button type="button" onClick={onCancel} style={{ minHeight: 30, padding: "0 10px" }}>
            Cancel
          </button>
        )}
      </div>

      {err && (
        <div role="alert" style={{ color: "var(--c)", fontWeight: 600 }}>
          {err}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          required
          aria-label="IP address or CIDR"
          placeholder="IP / CIDR (e.g. 10.10.10.24)"
          value={f.ip}
          onChange={(e) => set("ip", e.target.value.trim())}
        />
        <input
          required
          aria-label="Device name"
          placeholder="Device label (e.g. Finance PC 04)"
          value={f.label}
          onChange={(e) => set("label", e.target.value)}
        />
        <input
          aria-label="Hostname"
          placeholder="Hostname (e.g. pres-finance-pc04)"
          value={f.hostname}
          onChange={(e) => set("hostname", e.target.value)}
        />
        <select aria-label="Device type" value={f.type} onChange={(e) => set("type", e.target.value)}>
          {DEVICE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Building"
          value={f.building}
          onChange={(e) => handleBuildingChange(e.target.value)}
        >
          <option value="">-- Unassigned building --</option>
          {catalog.buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} — {b.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Floor"
          value={f.floor}
          onChange={(e) => handleFloorChange(e.target.value)}
          disabled={!f.building}
        >
          {Array.from({ length: maxFloors }, (_, i) => i + 1).map((fl) => (
            <option key={fl} value={fl}>
              {getFloorLabel(selectedBuilding, fl)}
            </option>
          ))}
        </select>
        <select
          aria-label="Room"
          value={f.room}
          onChange={(e) => set("room", e.target.value)}
          disabled={!f.building}
        >
          <option value="">-- Room --</option>
          {roomsForFloor.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Zone"
          value={f.zone}
          onChange={(e) => {
            const z = e.target.value;
            setF((prev) => ({
              ...prev,
              zone: z,
              criticality: CRITICALITY_BY_ZONE[z] || prev.criticality,
            }));
          }}
        >
          {Object.entries(ZONES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select aria-label="Status" value={f.status} onChange={(e) => set("status", e.target.value)}>
          <option value="online">online</option>
          <option value="offline">offline</option>
          <option value="isolated">isolated</option>
        </select>
        <input
          aria-label="MAC address"
          placeholder="MAC address"
          value={f.mac}
          onChange={(e) => set("mac", e.target.value)}
        />
        <input
          aria-label="Operating system"
          placeholder="OS (e.g. Windows 11)"
          value={f.os}
          onChange={(e) => set("os", e.target.value)}
        />
        <input
          aria-label="Wazuh agent ID"
          placeholder="Wazuh agent ID"
          value={f.wazuh_agent_id}
          onChange={(e) => set("wazuh_agent_id", e.target.value)}
        />
        <input
          aria-label="Owner or office"
          placeholder="Owner / Office"
          value={f.owner}
          onChange={(e) => set("owner", e.target.value)}
        />
        <input
          aria-label="Owner phone or extension"
          placeholder="Phone / ext."
          value={f.phone}
          onChange={(e) => set("phone", e.target.value)}
        />
        <input
          aria-label="Photo URL"
          placeholder="Photo URL (optional)"
          value={f.photo_url}
          onChange={(e) => set("photo_url", e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          className="flex-1"
          style={{ minWidth: 220 }}
          aria-label="How to find it physical hint"
          placeholder="Physical hint (e.g. Desk row B, 4th PC by east window)"
          value={f.physical_hint}
          onChange={(e) => set("physical_hint", e.target.value)}
        />
        <input
          className="flex-1"
          style={{ minWidth: 220 }}
          aria-label="Guard instructions"
          placeholder="Guard instructions (e.g. Unplug USB and isolate)"
          value={f.guard_instructions}
          onChange={(e) => set("guard_instructions", e.target.value)}
        />
      </div>

      <textarea
        aria-label="Device notes"
        placeholder="Notes"
        value={f.notes}
        onChange={(e) => set("notes", e.target.value)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4">
          <label className="flex gap-2 items-center">
            <input
              type="checkbox"
              checked={Boolean(f.protected)}
              onChange={(e) =>
                setF((prev) => ({
                  ...prev,
                  protected: e.target.checked,
                  isolatable: e.target.checked ? false : prev.isolatable,
                }))
              }
            />
            Protected (allowlisted, never isolated)
          </label>
          <label className="flex gap-2 items-center">
            <input
              type="checkbox"
              disabled={Boolean(f.protected)}
              checked={Boolean(f.isolatable && !f.protected)}
              onChange={(e) => set("isolatable", e.target.checked)}
            />
            Can be isolated
          </label>
        </div>
        <button className="go" type="submit">
          Save device
        </button>
      </div>
    </form>
  );
}

export function BuildingForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(
    () =>
      initial || {
        id: "",
        name: "",
        code: "",
        zone: "lab",
        criticality: "low",
        description: "",
        floors: 2,
        responsible: "",
        phone: "",
        hours: "08:00 - 18:00",
        notes: "",
      }
  );
  const set = (k, v) => setF((prev) => ({ ...prev, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    const id =
      f.id ||
      f.code.toLowerCase().replace(/[^a-z0-9]+/g, "-") ||
      `bldg-${Date.now().toString(36)}`;
    onSave({
      ...f,
      id,
      code: f.code.trim().toUpperCase(),
      name: f.name.trim(),
      floors: Math.max(1, Math.min(8, Number(f.floors) || 1)),
    });
  };

  return (
    <form className="p flex flex-col gap-3" style={{ padding: 16 }} onSubmit={submit}>
      <div className="flex justify-between items-center">
        <strong>{initial ? `Edit building (${initial.code})` : "Add building"}</strong>
        {onCancel && (
          <button type="button" onClick={onCancel} style={{ minHeight: 30, padding: "0 10px" }}>
            Cancel
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <input
          required
          aria-label="Building name"
          placeholder="Building name"
          value={f.name}
          onChange={(e) => set("name", e.target.value)}
        />
        <input
          required
          aria-label="Building code"
          placeholder="Code (e.g. MED)"
          value={f.code}
          onChange={(e) => set("code", e.target.value.toUpperCase())}
        />
        <select
          aria-label="Building zone"
          value={f.zone}
          onChange={(e) => {
            const z = e.target.value;
            setF((prev) => ({ ...prev, zone: z, criticality: CRITICALITY_BY_ZONE[z] || prev.criticality }));
          }}
        >
          {Object.entries(ZONES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          max={8}
          aria-label="Number of floors"
          placeholder="Floors"
          value={f.floors}
          onChange={(e) => set("floors", e.target.value)}
        />
        <input
          aria-label="Responsible person"
          placeholder="Responsible person"
          value={f.responsible}
          onChange={(e) => set("responsible", e.target.value)}
        />
        <input
          aria-label="Building phone"
          placeholder="Phone / ext."
          value={f.phone}
          onChange={(e) => set("phone", e.target.value)}
        />
        <input
          aria-label="Working hours"
          placeholder="Working hours"
          value={f.hours}
          onChange={(e) => set("hours", e.target.value)}
        />
      </div>
      <input
        aria-label="Description"
        placeholder="Short description"
        value={f.description}
        onChange={(e) => set("description", e.target.value)}
      />
      <textarea
        aria-label="Building notes"
        placeholder="Notes"
        value={f.notes}
        onChange={(e) => set("notes", e.target.value)}
      />
      <div className="flex justify-end">
        <button className="go" type="submit">
          Save building
        </button>
      </div>
    </form>
  );
}

export function RoomForm({ initial, buildings, onSave, onCancel }) {
  const defaultBuilding = initial?.building || buildings[0]?.id || "";
  const [f, setF] = useState(
    () =>
      initial || {
        id: "",
        building: defaultBuilding,
        floor: 1,
        name: "",
        purpose: "",
        notes: "",
      }
  );
  const set = (k, v) => setF((prev) => ({ ...prev, [k]: v }));
  const b = buildings.find((x) => x.id === f.building);

  const submit = (e) => {
    e.preventDefault();
    const id = f.id || `${f.building}-${f.floor}-${Date.now().toString(36)}`;
    onSave({
      ...f,
      id,
      floor: Number(f.floor) || 1,
      name: f.name.trim(),
    });
  };

  return (
    <form className="p flex flex-col gap-3" style={{ padding: 16 }} onSubmit={submit}>
      <div className="flex justify-between items-center">
        <strong>{initial ? `Edit room (${initial.name})` : "Add room"}</strong>
        {onCancel && (
          <button type="button" onClick={onCancel} style={{ minHeight: 30, padding: "0 10px" }}>
            Cancel
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <select aria-label="Room building" value={f.building} onChange={(e) => set("building", e.target.value)}>
          {buildings.map((x) => (
            <option key={x.id} value={x.id}>
              {x.code} — {x.name}
            </option>
          ))}
        </select>
        <select aria-label="Room floor" value={f.floor} onChange={(e) => set("floor", Number(e.target.value))}>
          {Array.from({ length: b?.floors || 4 }, (_, i) => i + 1).map((fl) => (
            <option key={fl} value={fl}>
              {getFloorLabel(b, fl)}
            </option>
          ))}
        </select>
        <input
          required
          aria-label="Room name or number"
          placeholder="Room name / number"
          value={f.name}
          onChange={(e) => set("name", e.target.value)}
        />
        <input
          aria-label="Room purpose"
          placeholder="Purpose (e.g. Server Hall)"
          value={f.purpose}
          onChange={(e) => set("purpose", e.target.value)}
        />
      </div>
      <input
        aria-label="Room notes"
        placeholder="Physical notes"
        value={f.notes}
        onChange={(e) => set("notes", e.target.value)}
      />
      <div className="flex justify-end">
        <button className="go" type="submit">
          Save room
        </button>
      </div>
    </form>
  );
}

