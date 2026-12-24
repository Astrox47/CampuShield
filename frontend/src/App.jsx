import { useState, useEffect, useCallback } from "react";
import { API, call } from "./api";
import {
  enrichAssetsWithSeed,
  loadCampusCatalog,
  loadLocalState,
  normalizeDevice,
  resetStoredDemo,
  saveCampusCatalog,
  saveLocalState,
} from "./campusStore";
import GlobalSearch from "./components/shell/GlobalSearch";
import NavRail from "./components/shell/NavRail";
import SplashScreen from "./components/shell/SplashScreen";
import TopBar from "./components/shell/TopBar";
import ToastStack from "./components/ui/ToastStack";
import Assets from "./pages/Assets";
import Incidents from "./pages/Incidents";
import NotFound from "./pages/NotFound";
import Overview from "./pages/Overview";
import Safeguards from "./pages/Safeguards";
import Settings from "./pages/Settings";
import Telemetry from "./pages/Telemetry";
import Triage from "./pages/Triage";
import { SAMPLE } from "./sample";

const KNOWN_VIEWS = new Set([
  "Overview",
  "Triage",
  "Incidents",
  "Assets",
  "Safeguards",
  "Telemetry",
  "Settings",
]);

function isRootPath() {
  if (typeof window === "undefined") return true;
  const p = window.location.pathname;
  return p === "/" || p === "/index.html" || p === "";
}

export default function App() {
  const [s, setS] = useState(() =>
    API ? { exam: false, events: [], incidents: [], assets: [] } : loadLocalState(SAMPLE)
  );
  const [catalog, setCatalog] = useState(() => loadCampusCatalog());
  const [view, setView] = useState(() => (isRootPath() ? "Overview" : "NotFound"));
  const [assetsMode, setAssetsMode] = useState("Table");
  const [mapFocus, setMapFocus] = useState(null);
  const [dark, setDark] = useState(false);
  const [sel, setSel] = useState(null);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const [initialLoading, setInitialLoading] = useState(Boolean(API));
  const [splashPreview, setSplashPreview] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    document.title =
      view === "NotFound" || !KNOWN_VIEWS.has(view) ? "404 · CampuShield" : `${view} · CampuShield`;
  }, [view]);

  const pushToast = useCallback((message, tone = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  useEffect(() => {
    if (!API) saveLocalState(s);
  }, [s]);

  useEffect(() => {
    saveCampusCatalog(catalog);
  }, [catalog]);

  // Global Cmd/Ctrl+K search shortcut
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const reload = useCallback(async () => {
    if (!API) return;
    try {
      const [events, incidents, assets, mode] = await Promise.all([
        call("/events?limit=200"),
        call("/incidents"),
        call("/assets"),
        call("/mode"),
      ]);
      setS((o) => ({
        ...o,
        events,
        incidents,
        assets: enrichAssetsWithSeed(assets),
        exam: mode.exam,
      }));
    } catch (e) {
      setError(e.message);
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!API) return;
    reload();
    const es = new EventSource(API + "/stream");
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    es.onmessage = (m) => {
      const e = JSON.parse(m.data);
      setS((o) => ({ ...o, events: [e, ...o.events.filter((x) => x.id !== e.id)].slice(0, 200) }));
      reload();
    };
    return () => es.close();
  }, [reload]);

  const act = async (method, path, body, local, toastMsg, toastTone = "success") => {
    if (!API) {
      setS(local);
      if (toastMsg) pushToast(toastMsg, toastTone);
      return;
    }
    try {
      await call(path, method, body);
      if (toastMsg) pushToast(toastMsg, toastTone);
    } catch (e) {
      setError(e.message);
      pushToast(e.message, "error");
    }
    await reload();
  };

  const status = (i, value, action) => (o) => ({
    ...o,
    assets: o.assets.map((d) =>
      d.ip === i.src_ip ? { ...d, status: value === "isolated" ? "isolated" : "online" } : d
    ),
    incidents: o.incidents.map((x) =>
      x.id === i.id
        ? { ...x, status: value, audit: [...(x.audit || []), { time: new Date().toISOString(), action }] }
        : x
    ),
  });

  const name = (ip) => s.assets.find((a) => a.ip === ip)?.label || ip;
  const isolate = (i) =>
    act(
      "POST",
      `/incidents/${i.id}/isolate`,
      undefined,
      status(i, "isolated", "Isolated by admin"),
      `Isolated ${name(i.src_ip)} (${i.src_ip}).`,
      "warning"
    );
  const rollback = (i) =>
    act(
      "POST",
      `/incidents/${i.id}/rollback`,
      undefined,
      status(i, "rolled_back", "Rolled back by admin"),
      `Rolled back isolation for ${name(i.src_ip)}.`,
      "success"
    );

  const block = async (ip) => {
    const protectedMsg = `Refused: ${ip} is protected infrastructure. Blocking it could cut off many users.`;
    if (!API) {
      const msg = s.assets.some((a) => a.ip === ip && a.protected)
        ? protectedMsg
        : `Sample mode: ${ip} would be blocked.`;
      pushToast(msg, msg.startsWith("Refused") ? "error" : "info");
      return msg;
    }
    try {
      await call("/block", "POST", { ip });
      pushToast(`Blocked ${ip}.`, "success");
      return `Blocked ${ip}.`;
    } catch (e) {
      pushToast(e.message, "error");
      return e.message;
    }
  };

  const path = (ip) => `/assets/${encodeURIComponent(ip)}`;
  const save = (a) => {
    const dev = normalizeDevice(a, catalog.buildings);
    return act(
      "PUT",
      path(dev.ip),
      dev,
      (o) => ({ ...o, assets: [...o.assets.filter((x) => x.ip !== dev.ip), dev] }),
      `Saved asset ${dev.label} (${dev.ip}).`,
      "success"
    );
  };
  const remove = (ip) =>
    act(
      "DELETE",
      path(ip),
      undefined,
      (o) => ({ ...o, assets: o.assets.filter((x) => x.ip !== ip) }),
      `Removed ${ip}.`,
      "info"
    );

  const saveBuilding = (b) => {
    setCatalog((prev) => {
      const exists = prev.buildings.find((x) => x.id === b.id);
      const idx = prev.buildings.length;
      const districtMap = { admin: "admin", core: "core", wifi: "wifi", lab: "labs" };
      const enriched = {
        ...b,
        district: b.district || exists?.district || districtMap[b.zone] || "labs",
        style: b.style || exists?.style || "fci",
        pos: b.pos || exists?.pos || [-17 + (idx % 4) * 11, 15.5],
        size: b.size || exists?.size || [5.4, 4.0],
      };
      return { ...prev, buildings: [...prev.buildings.filter((x) => x.id !== enriched.id), enriched] };
    });
    pushToast(`Saved building ${b.name}.`, "success");
  };
  const removeBuilding = (id) => {
    setCatalog((prev) => ({
      ...prev,
      buildings: prev.buildings.filter((x) => x.id !== id),
      rooms: prev.rooms.filter((r) => r.building !== id),
    }));
    pushToast("Removed building.", "info");
  };
  const saveRoom = (r) => {
    setCatalog((prev) => ({ ...prev, rooms: [...prev.rooms.filter((x) => x.id !== r.id), r] }));
    pushToast(`Saved room ${r.name}.`, "success");
  };
  const removeRoom = (id) => {
    setCatalog((prev) => ({ ...prev, rooms: prev.rooms.filter((x) => x.id !== id) }));
    pushToast("Removed room.", "info");
  };
  const importCampus = (data) => {
    if (Array.isArray(data.buildings) || Array.isArray(data.rooms)) {
      setCatalog((prev) => ({
        districts: data.districts || prev.districts,
        buildings: data.buildings || prev.buildings,
        rooms: data.rooms || prev.rooms,
      }));
    }
    if (Array.isArray(data.devices)) {
      const normalized = data.devices.map((d) => normalizeDevice(d, data.buildings || catalog.buildings));
      setS((o) => ({ ...o, assets: normalized }));
    }
    pushToast("Imported campus JSON dataset.", "success");
  };
  const resetSeed = () => {
    resetStoredDemo();
    const freshCatalog = loadCampusCatalog();
    setCatalog(freshCatalog);
    if (!API) setS(loadLocalState(SAMPLE));
    pushToast("Restored default seed dataset.", "success");
  };

  const locateDevice = (dev) => {
    setMapFocus({
      buildingId: dev.building || null,
      floor: dev.floor ? Number(dev.floor) : null,
      roomId: dev.room || null,
      deviceId: dev.id || null,
    });
    setAssetsMode("Map");
    setView("Assets");
  };

  const showIncidentOnMap = (inc) => {
    const dev =
      s.assets.find((d) => d.ip === inc.src_ip && d.building) ||
      s.assets.find((d) => d.ip === inc.dst_ip && d.building);
    if (dev) locateDevice(dev);
    else {
      setAssetsMode("Map");
      setView("Assets");
    }
  };

  const simulate = (scenario) => {
    const now = new Date().toISOString();
    const nextEventId = Math.max(100, ...s.events.map((e) => Number(e.id) || 0)) + 1;
    const nextIncId = Math.max(10, ...s.incidents.map((i) => Number(i.id) || 0)) + 1;

    if (scenario === "clear_active") {
      setS((o) => ({
        ...o,
        assets: o.assets.map((d) => (d.status === "isolated" ? { ...d, status: "online" } : d)),
        incidents: [],
        events: o.events.filter((e) => e.verdict === "suppressed"),
      }));
      pushToast("Cleared active simulated incidents.", "info");
      return;
    }

    if (scenario === "usb_presidency") {
      const ev = {
        id: nextEventId,
        time: now,
        src_ip: "10.10.10.24",
        dst_ip: "10.10.10.24",
        src_zone: "admin",
        dst_zone: "admin",
        verdict: "critical",
        reason: "USB storage followed by unauthorized executable on admin PC",
        incident_id: nextIncId,
        exam: s.exam,
        wazuh: { rule_id: "6416", level: 12, description: "USB flash drive inserted + unknown .exe launched" },
      };
      const inc = {
        id: nextIncId,
        title: "Unauthorized USB executable launched in Presidency Finance Office",
        severity: "critical",
        status: "open",
        src_ip: "10.10.10.24",
        dst_ip: "10.10.10.24",
        what: "Someone plugged a USB flash drive into Finance Desk PC 04 and ran an unknown program.",
        impact: "A critical Presidency Finance workstation is exposed to malware.",
        action: "Isolate Finance Desk PC 04 now, go to 2nd floor Finance Office desk row B, and unplug the USB drive.",
        events: [ev],
        ruleset: "Simulated: pending nftables isolation snapshot.",
        audit: [{ time: now, action: "Alert triggered (USB + exe)" }],
      };
      setS((o) => ({
        ...o,
        events: [ev, ...o.events].slice(0, 200),
        incidents: [inc, ...o.incidents.filter((x) => x.src_ip !== "10.10.10.24")],
      }));
      pushToast("Simulated critical USB alert on Presidency PC.", "error");
      return;
    }

    if (scenario === "lab_scan") {
      const ev = {
        id: nextEventId,
        time: now,
        src_ip: "192.168.50.31",
        dst_ip: "10.10.30.14",
        src_zone: "lab",
        dst_zone: "lab",
        verdict: "suppressed",
        reason: "Lab-to-lab scan, logged only",
        incident_id: null,
        exam: s.exam,
        wazuh: { rule_id: "86601", level: 3, description: "Port scan" },
      };
      setS((o) => ({ ...o, events: [ev, ...o.events].slice(0, 200) }));
      pushToast("Simulated suppressed lab-to-lab scan.", "info");
      return;
    }

    if (scenario === "wifi_server") {
      const ev = {
        id: nextEventId,
        time: now,
        src_ip: "10.10.50.42",
        dst_ip: "10.10.20.12",
        src_zone: "wifi",
        dst_zone: "core",
        verdict: "medium",
        reason: "Wi-Fi device probing Exam Portal server",
        incident_id: nextIncId,
        exam: s.exam,
        wazuh: { rule_id: "86601", level: 6, description: "Port scan" },
      };
      const inc = {
        id: nextIncId,
        title: "Wi-Fi guest laptop scanned the Exam Portal server",
        severity: "medium",
        status: "open",
        src_ip: "10.10.50.42",
        dst_ip: "10.10.20.12",
        what: "An unmanaged laptop on Student Union Wi-Fi scanned the Exam Portal in IT Center.",
        impact: "Untrusted campus Wi-Fi traffic probed a critical core server.",
        action: "This laptop is unmanaged. Ask IT to disconnect its MAC at the Student Union access point.",
        events: [ev],
        ruleset: "",
        audit: [{ time: now, action: "Cross-zone probe logged" }],
      };
      setS((o) => ({
        ...o,
        events: [ev, ...o.events].slice(0, 200),
        incidents: [inc, ...o.incidents.filter((x) => x.src_ip !== "10.10.50.42")],
      }));
      pushToast("Simulated Wi-Fi to Exam Portal scan.", "warning");
    }
  };

  const open = (id) => {
    setSel(id);
    setView("Incidents");
  };

  const handleExamChange = (exam) =>
    act(
      "PUT",
      "/mode",
      { exam },
      (o) => ({ ...o, exam }),
      `Academic Mode set to ${exam ? "Exam Period" : "Normal Term"}.`,
      "info"
    );

  const handleSearchJump = (r) => {
    if (r.kind === "page") setView(r.id);
    if (r.kind === "incident") open(r.id);
    if (r.kind === "asset" && r.raw) locateDevice(r.raw);
    if (r.kind === "building") {
      setMapFocus({ buildingId: r.id, floor: null, roomId: null, deviceId: null });
      setAssetsMode("Map");
      setView("Assets");
    }
  };

  const subCrumb =
    view === "Assets"
      ? assetsMode
      : view === "Incidents" && sel
        ? `INC-${String(sel).padStart(4, "0")}`
        : null;

  const openIncidentsCount = s.incidents.filter((i) => i.status !== "rolled_back").length;

  const navigate = (nextView) => {
    if (!isRootPath() && typeof window !== "undefined") {
      window.history.replaceState(null, "", "/");
    }
    setView(nextView);
  };

  if (initialLoading || splashPreview) {
    return (
      <div className={"cs" + (dark ? " dk" : "")}>
        <div style={{ position: "relative" }}>
          <SplashScreen
            message={
              splashPreview
                ? "CampuShield Security Operations Platform"
                : "Connecting to CampuShield backend..."
            }
          />
          {splashPreview && (
            <button
              type="button"
              className="go"
              onClick={() => setSplashPreview(false)}
              style={{ position: "fixed", bottom: 32, left: "50%", transform: "translateX(-50%)" }}
            >
              Return to Console
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={"cs flex" + (dark ? " dk" : "")}>
      <NavRail view={view} setView={navigate} openIncidentsCount={openIncidentsCount} />

      <div className="flex flex-col flex-1" style={{ minWidth: 0 }}>
        <TopBar
          view={view === "NotFound" ? "404" : view}
          subCrumb={subCrumb}
          api={API}
          live={live}
          exam={s.exam}
          dark={dark}
          incidents={s.incidents}
          onExamChange={handleExamChange}
          onDarkChange={setDark}
          onOpenSearch={() => setSearchOpen(true)}
          onNavigateIncident={open}
          onNavigate={navigate}
        />

        {error && (
          <div
            role="alert"
            className="flex justify-between items-center"
            style={{
              padding: "10px 20px",
              background: "color-mix(in srgb, var(--c) 12%, var(--bg))",
              borderBottom: "1px solid var(--c)",
              color: "var(--c)",
              fontWeight: 500,
            }}
          >
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} style={{ minHeight: 28 }}>
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1">
          {view === "Overview" && (
            <Overview
              s={s}
              catalog={catalog}
              name={name}
              onOpenIncident={open}
              onShowOnMap={showIncidentOnMap}
              onNavigate={navigate}
            />
          )}
          {view === "Triage" && (
            <Triage s={s} name={name} open={open} rollback={rollback} isolate={isolate} />
          )}
          {view === "Incidents" && (
            <Incidents
              s={s}
              name={name}
              sel={sel}
              setSel={setSel}
              isolate={isolate}
              rollback={rollback}
              block={block}
              onShowOnMap={showIncidentOnMap}
            />
          )}
          {view === "Assets" && (
            <Assets
              s={s}
              catalog={catalog}
              dark={dark}
              assetsMode={assetsMode}
              setAssetsMode={setAssetsMode}
              mapFocus={mapFocus}
              onClearMapFocus={() => setMapFocus(null)}
              onLocateDevice={locateDevice}
              onIsolate={isolate}
              onRollback={rollback}
              onSimulate={simulate}
              save={save}
              remove={remove}
              saveBuilding={saveBuilding}
              removeBuilding={removeBuilding}
              saveRoom={saveRoom}
              removeRoom={removeRoom}
              onImportCampus={importCampus}
              onResetSeed={resetSeed}
            />
          )}
          {view === "Safeguards" && (
            <Safeguards s={s} catalog={catalog} save={save} remove={remove} block={block} />
          )}
          {view === "Telemetry" && <Telemetry s={s} name={name} />}
          {view === "Settings" && (
            <Settings
              s={s}
              live={live}
              dark={dark}
              onDarkChange={setDark}
              onExamChange={handleExamChange}
              onResetSeed={resetSeed}
              onPreviewSplash={() => setSplashPreview(true)}
            />
          )}
          {(view === "NotFound" || !KNOWN_VIEWS.has(view)) && (
            <NotFound
              path={typeof window !== "undefined" ? window.location.pathname : "/"}
              onBackHome={() => navigate("Overview")}
            />
          )}
        </main>
      </div>

      <GlobalSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        incidents={s.incidents}
        assets={s.assets}
        buildings={catalog.buildings}
        onJump={handleSearchJump}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
