import seed from "./data/campusSeed.json" with { type: "json" };

const STORAGE_KEY = "campushield.campus.v1";
const STATE_KEY = "campushield.state.v1";

export const DEVICE_TYPES = [
  "workstation",
  "server",
  "switch",
  "firewall",
  "access point",
  "printer",
  "camera",
  "kiosk",
];

export const CRITICALITY_BY_ZONE = {
  admin: "critical",
  core: "critical",
  lab: "low",
  wifi: "untrusted",
};

export function isValidIpOrCidr(value) {
  const s = String(value || "").trim();
  const [ip, prefix] = s.split("/");
  if (!ip || s.split("/").length > 2) return false;
  const parts = ip.split(".");
  if (parts.length !== 4) return false;
  if (!parts.every((p) => /^\d+$/.test(p) && Number(p) >= 0 && Number(p) <= 255)) return false;
  if (prefix !== undefined) {
    if (!/^\d+$/.test(prefix) || Number(prefix) < 0 || Number(prefix) > 32) return false;
  }
  return true;
}

export function loadCampusCatalog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.buildings) && Array.isArray(parsed.rooms)) {
        return {
          districts: parsed.districts || seed.districts,
          buildings: parsed.buildings,
          rooms: parsed.rooms,
        };
      }
    }
  } catch {
    // Fall back to static JSON seed when storage is unavailable or corrupt.
  }
  return {
    districts: structuredClone(seed.districts),
    buildings: structuredClone(seed.buildings),
    rooms: structuredClone(seed.rooms),
  };
}

export function saveCampusCatalog(catalog) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

export function loadLocalState(fallbackSample) {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.assets) && Array.isArray(parsed.events) && Array.isArray(parsed.incidents)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to sample seed.
  }
  return structuredClone(fallbackSample);
}

export function saveLocalState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors.
  }
}

export function resetStoredDemo() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STATE_KEY);
  } catch {
    // Ignore.
  }
}

export function enrichAssetsWithSeed(apiAssets) {
  const byIp = new Map(seed.devices.map((d) => [d.ip, d]));
  return apiAssets.map((a) => {
    const base = byIp.get(a.ip);
    if (!base) return normalizeDevice(a);
    return normalizeDevice({ ...base, ...a });
  });
}

export function normalizeDevice(d, buildings = seed.buildings) {
  const b = buildings.find((x) => x.id === d.building);
  const zone = d.zone || b?.zone || "lab";
  const criticality = d.criticality || b?.criticality || CRITICALITY_BY_ZONE[zone] || "low";
  const label = d.label || d.hostname || d.ip;
  return {
    id: d.id || `dev-${d.ip.replace(/[^a-zA-Z0-9]/g, "-")}`,
    hostname: d.hostname || label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    label,
    type: d.type || "workstation",
    ip: String(d.ip || "").trim(),
    mac: d.mac || "",
    os: d.os || "",
    wazuh_agent_id: d.wazuh_agent_id || "",
    building: d.building || "",
    floor: Number(d.floor) || 1,
    room: d.room || "",
    owner: d.owner || "",
    phone: d.phone || "",
    criticality,
    zone,
    status: d.status || "online",
    last_seen: d.last_seen || new Date().toISOString(),
    physical_hint: d.physical_hint || "",
    guard_instructions: d.guard_instructions || "",
    protected: Boolean(d.protected),
    isolatable: Boolean(d.protected ? false : d.isolatable),
    notes: d.notes || "",
    photo_url: d.photo_url || "",
  };
}

export function getEffectiveDeviceStatus(device, incidents) {
  const isolatedInc = incidents.find((i) => i.src_ip === device.ip && i.status === "isolated");
  if (isolatedInc || device.status === "isolated") return "isolated";
  return device.status || "online";
}

export function getFloorLabel(building, floorNum) {
  if (building?.id === "itc") {
    if (floorNum === 1) return "Ground (Guard & NOC)";
    if (floorNum === 2) return "1F (Server Hall)";
    if (floorNum === 3) return "2F (Network Room)";
  }
  if (floorNum === 1) return "1st Floor";
  if (floorNum === 2) return "2nd Floor";
  if (floorNum === 3) return "3rd Floor";
  return `${floorNum}th Floor`;
}

export function getDeviceIncident(device, incidents) {
  if (!device) return null;
  const openFirst = incidents.filter((i) => i.status !== "rolled_back");
  return (
    openFirst.find((i) => i.src_ip === device.ip) ||
    openFirst.find((i) => i.dst_ip === device.ip) ||
    incidents.find((i) => i.src_ip === device.ip || i.dst_ip === device.ip) ||
    null
  );
}

export function buildGuardBrief(device, incident, building, room) {
  const floorName = building ? getFloorLabel(building, device.floor) : `Floor ${device.floor || 1}`;
  const roomName = room ? room.name : device.room || "Unassigned room";
  const where = building
    ? `${building.name}, ${floorName}, ${roomName}${device.physical_hint ? ` — ${device.physical_hint}` : ""}`
    : device.physical_hint || `IP ${device.ip} (unmapped building)`;

  if (!incident) {
    return {
      where,
      what: device.protected
        ? "This protected campus device is operating normally."
        : "No active security alert on this device.",
      steps: device.guard_instructions
        ? [device.guard_instructions]
        : ["No action needed. Keep normal watch."],
    };
  }

  const isTarget = incident.dst_ip === device.ip && incident.src_ip !== device.ip;
  const steps = [];
  if (device.protected) {
    steps.push("Do NOT isolate or unplug this device — it is protected university infrastructure.");
    steps.push("Look at the attacking source on the map and isolate that source instead.");
    if (building?.responsible) {
      steps.push(`Notify ${building.responsible} (${building.phone || "on-call"}) if disruption occurs.`);
    }
  } else if (device.status === "isolated" || incident.status === "isolated") {
    steps.push(`Go physically to ${where}.`);
    steps.push("Check who is seated at the machine and unplug any unauthorized USB drive.");
    steps.push("Only click 1-Click Rollback after the person and machine are cleared.");
  } else if (!device.isolatable) {
    steps.push(`Locate the user at ${where}.`);
    steps.push("This device is unmanaged (Wi-Fi / BYOD) — ask IT to block its MAC at the access point.");
    if (device.guard_instructions) steps.push(device.guard_instructions);
  } else {
    steps.push("Click Isolate Host below to cut network access immediately.");
    steps.push(`Send a guard to ${where} to inspect the machine.`);
    if (device.guard_instructions) steps.push(device.guard_instructions);
  }

  return {
    where,
    what: isTarget
      ? `${incident.title}. This device is the target being attacked.`
      : incident.what || incident.title,
    steps,
  };
}

export function getBuildingSecurityState(buildingId, devices, events, incidents, catalog) {
  const bDevices = devices.filter((d) => d.building === buildingId);
  const bIps = new Set(bDevices.map((d) => d.ip));
  const ipToBuilding = new Map(devices.map((d) => [d.ip, d.building]));

  const matchingIncidents = incidents.filter((i) => {
    if (i.status === "rolled_back") return false;
    return bIps.has(i.src_ip) || bIps.has(i.dst_ip);
  });

  const hasIsolated =
    bDevices.some((d) => getEffectiveDeviceStatus(d, incidents) === "isolated") ||
    matchingIncidents.some((i) => i.src_ip && bIps.has(i.src_ip) && i.status === "isolated");

  const criticalInc = matchingIncidents.find((i) => i.severity === "critical");
  const mediumInc = matchingIncidents.find((i) => i.severity === "medium");

  const hasSuppressed = events.some(
    (e) => e.verdict === "suppressed" && (bIps.has(e.src_ip) || bIps.has(e.dst_ip))
  );

  let status = "normal";
  if (criticalInc) status = "critical";
  else if (mediumInc) status = "medium";
  else if (hasSuppressed) status = "suppressed";

  const affectedDeviceIds = new Set();
  const affectedFloors = new Set();
  for (const inc of matchingIncidents) {
    for (const d of bDevices) {
      if (d.ip === inc.src_ip || d.ip === inc.dst_ip) {
        affectedDeviceIds.add(d.id);
        affectedFloors.add(Number(d.floor) || 1);
      }
    }
  }

  const crossZoneArcs = [];
  for (const inc of matchingIncidents) {
    const srcB = ipToBuilding.get(inc.src_ip);
    const dstB = ipToBuilding.get(inc.dst_ip);
    if (srcB && dstB && srcB !== dstB && buildingId === srcB) {
      const targetBuilding = catalog.buildings.find((b) => b.id === dstB);
      if (targetBuilding) {
        crossZoneArcs.push({
          incidentId: inc.id,
          severity: inc.severity,
          fromId: srcB,
          toId: dstB,
        });
      }
    }
  }

  return {
    status,
    hasIsolated,
    activeIncidents: matchingIncidents,
    affectedDeviceIds,
    affectedFloors,
    crossZoneArcs,
    deviceCount: bDevices.length,
    onlineCount: bDevices.filter((d) => getEffectiveDeviceStatus(d, incidents) !== "offline").length,
  };
}

export function exportDevicesCsv(devices) {
  const headers = [
    "id",
    "hostname",
    "label",
    "type",
    "ip",
    "mac",
    "os",
    "wazuh_agent_id",
    "building",
    "floor",
    "room",
    "owner",
    "phone",
    "criticality",
    "zone",
    "status",
    "protected",
    "isolatable",
    "physical_hint",
    "guard_instructions",
    "notes",
  ];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [headers.join(","), ...devices.map((d) => headers.map((h) => esc(d[h])).join(","))];
  return rows.join("\n");
}
