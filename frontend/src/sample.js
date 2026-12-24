import seed from "./data/campusSeed.json";
import { normalizeDevice } from "./campusStore";

export const ZONES = {
  lab: "Student Labs",
  core: "Core Servers",
  wifi: "Campus Wi-Fi / BYOD",
  admin: "Presidency / Admin",
};

export const CRIT = {
  lab: "low criticality",
  core: "critical",
  wifi: "untrusted",
  admin: "critical",
};

export const COLOR = {
  critical: "var(--c)",
  high: "var(--c)",
  medium: "var(--m)",
  low: "var(--o)",
  suppressed: "var(--sev-muted)",
  info: "var(--sev-muted)",
  isolated: "var(--c)",
  online: "var(--o)",
  offline: "var(--sev-muted)",
};

export const CSS = "";

export const BLANK = {
  ip: "",
  label: "",
  hostname: "",
  type: "workstation",
  mac: "",
  os: "",
  wazuh_agent_id: "",
  building: "",
  floor: 1,
  room: "",
  owner: "",
  phone: "",
  criticality: "low",
  zone: "lab",
  status: "online",
  physical_hint: "",
  guard_instructions: "",
  protected: false,
  isolatable: false,
  notes: "",
  photo_url: "",
};

export const time = (s) => (s ? new Date(s).toLocaleTimeString("en-GB") : "");

const t = "2026-12-13T10:";
const ev = (id, min, a, b, src_zone, dst_zone, verdict, level, description, reason, incident_id) => ({
  id,
  time: `${t}${min}:00`,
  src_ip: `192.168.50.${a}`,
  dst_ip: `192.168.50.${b}`,
  src_zone,
  dst_zone,
  verdict,
  reason,
  incident_id,
  exam: false,
  wazuh: { rule_id: description === "Port scan" ? "86601" : "5763", level, description },
});

const E = [
  ev(14, "16", 30, 40, "lab", "core", "critical", 10, "SSH brute force", "Scan then password guessing", 1),
  ev(13, "14", 30, 40, "lab", "core", "medium", 3, "Port scan", "Lab device probing a core server", 1),
  ev(12, "11", 77, 45, "wifi", "core", "medium", 10, "SSH brute force", "Password guessing on a core server", 2),
  ...Array.from({ length: 11 }, (_, n) =>
    ev(11 - n, String(10 - n).padStart(2, "0"), 30 + n, 31 + n, "lab", "lab", "suppressed", 3, "Port scan", "Lab-to-lab scan, logged only")
  ),
];

export const SAMPLE = {
  exam: false,
  events: E,
  incidents: [
    {
      id: 1,
      title: "Password guessing on the grading server after a port scan",
      severity: "critical",
      status: "isolated",
      src_ip: "192.168.50.30",
      dst_ip: "192.168.50.40",
      what: "A lab PC scanned the grading server, then tried to guess its password.",
      impact: "A student lab reached a critical core server.",
      action: "Check who is using the lab PC. Roll back only after it is cleared.",
      events: [E[1], E[0]],
      ruleset: "Sample: the saved nftables ruleset appears here.",
      audit: [{ time: `${t}16:02`, action: "Isolated automatically" }],
    },
    {
      id: 2,
      title: "Wi-Fi device guessed passwords on the student portal",
      severity: "medium",
      status: "open",
      src_ip: "192.168.50.77",
      dst_ip: "192.168.50.45",
      what: "A device on campus Wi-Fi tried to guess a password on the portal.",
      impact: "An untrusted device reached a core server.",
      action: "The device is unmanaged. Block it at the access point or switch.",
      events: [E[2]],
      audit: [],
    },
  ],
  assets: seed.devices.map((d) =>
    normalizeDevice(
      d.ip === "192.168.50.30" ? { ...d, status: "isolated" } : d,
      seed.buildings
    )
  ),
};
