import { Component, Suspense, lazy, useEffect, useMemo, useState } from "react";
import { ChevronRight, FlaskConical, RotateCcw } from "lucide-react";
import { getBuildingSecurityState, getEffectiveDeviceStatus, getFloorLabel } from "../../campusStore";
import SplashScreen from "../shell/SplashScreen";
import Logo from "../ui/Logo";
import CampusDrawer from "./CampusDrawer";

const CampusScene = lazy(() => import("./CampusScene"));

class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function hasWebGLSupport() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl") || canvas.getContext("webgl2")));
  } catch {
    return false;
  }
}

const ZONE_FILTERS = [
  ["all", "All"],
  ["admin", "Presidency"],
  ["core", "Core Servers"],
  ["lab", "Labs"],
  ["wifi", "Wi-Fi"],
  ["perimeter", "Perimeter"],
];

export default function CampusMap({
  s,
  catalog,
  dark,
  mapFocus,
  onClearMapFocus,
  onSaveDevice,
  onRemoveDevice,
  onIsolate,
  onRollback,
  onSimulate,
  onFallbackToTable,
}) {
  const [zoneFilter, setZoneFilter] = useState("all");
  const [hoveredBuildingId, setHoveredBuildingId] = useState(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState(null);
  const [selectedFloor, setSelectedFloor] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState(null);
  const [resetNonce, setResetNonce] = useState(0);
  const [devOpen, setDevOpen] = useState(false);
  const [hiddenTab, setHiddenTab] = useState(() => (typeof document !== "undefined" ? document.hidden : false));
  const webglOk = useMemo(() => hasWebGLSupport(), []);

  useEffect(() => {
    const onVis = () => setHiddenTab(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!mapFocus) return;
    setZoneFilter("all");
    setSelectedBuildingId(mapFocus.buildingId || null);
    setSelectedFloor(mapFocus.floor || null);
    setSelectedRoomId(mapFocus.roomId || null);
    setSelectedDeviceId(mapFocus.deviceId || null);
    if (onClearMapFocus) onClearMapFocus();
  }, [mapFocus, onClearMapFocus]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setDevOpen((prev) => !prev);
        return;
      }
      if (e.key !== "Escape") return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (selectedDeviceId) setSelectedDeviceId(null);
      else if (selectedRoomId) setSelectedRoomId(null);
      else if (selectedFloor) setSelectedFloor(null);
      else if (selectedBuildingId) setSelectedBuildingId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedBuildingId, selectedFloor, selectedRoomId, selectedDeviceId]);

  const buildingSecurity = useMemo(() => {
    const map = {};
    for (const b of catalog.buildings) {
      map[b.id] = getBuildingSecurityState(b.id, s.assets, s.events, s.incidents, catalog);
    }
    return map;
  }, [catalog, s.assets, s.events, s.incidents]);

  const activeIncidentsCount = s.incidents.filter((i) => i.status !== "rolled_back").length;
  const isolatedCount = s.assets.filter((d) => getEffectiveDeviceStatus(d, s.incidents) === "isolated").length;
  const onlineCount = s.assets.filter((d) => getEffectiveDeviceStatus(d, s.incidents) !== "offline").length;

  const selectedBuilding = catalog.buildings.find((b) => b.id === selectedBuildingId) || null;
  const selectedRoom = catalog.rooms.find((r) => r.id === selectedRoomId) || null;
  const selectedDevice = s.assets.find((d) => d.id === selectedDeviceId) || null;

  const handleSelectBuilding = (id) => {
    setSelectedBuildingId(id);
    setSelectedFloor(null);
    setSelectedRoomId(null);
    setSelectedDeviceId(null);
  };

  const handleSelectFloor = (f) => {
    setSelectedFloor(f);
    setSelectedRoomId(null);
    setSelectedDeviceId(null);
  };

  const handleSelectRoom = (r) => {
    setSelectedRoomId(r);
    setSelectedDeviceId(null);
  };

  const handleResetView = () => {
    setZoneFilter("all");
    handleSelectBuilding(null);
    setResetNonce((n) => n + 1);
  };

  if (!webglOk) {
    return (
      <div className="p flex flex-col items-start gap-2" style={{ padding: 24 }}>
        <div style={{ color: "var(--d)", opacity: 0.35 }}>
          <Logo variant="mark" theme="mono" size={40} decorative />
        </div>
        <strong>3D Campus Map unavailable</strong>
        <p style={{ color: "var(--d)", marginTop: 2 }}>
          WebGL is disabled or unsupported in this browser. Switching back to the Assets table view.
        </p>
        <button className="go" style={{ marginTop: 6 }} onClick={onFallbackToTable}>
          Open Table View
        </button>
      </div>
    );
  }

  const webglFallback = (
    <div className="p flex flex-col items-start gap-2" style={{ padding: 24 }}>
      <div style={{ color: "var(--d)", opacity: 0.35 }}>
        <Logo variant="mark" theme="mono" size={40} decorative />
      </div>
      <strong>Unable to initialize 3D map</strong>
      <p style={{ color: "var(--d)", marginTop: 2 }}>
        Your graphics context reported an error. Use the Table view to manage devices.
      </p>
      <button className="go" style={{ marginTop: 6 }} onClick={onFallbackToTable}>
        Open Table View
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      {/* Compact monospace HUD */}
      <div className="p flex flex-wrap justify-between items-center gap-3" style={{ padding: "8px 14px" }}>
        <div className="flex items-center gap-4 flex-wrap">
          <Logo variant="mark" theme="auto" size={30} />
          {[
            ["BUILDINGS MONITORED", catalog.buildings.length, "var(--i)"],
            ["DEVICES ONLINE", `${onlineCount}/${s.assets.length}`, "var(--o)"],
            ["ACTIVE INCIDENTS", activeIncidentsCount, activeIncidentsCount ? "var(--c)" : "var(--d)"],
            ["ISOLATED", isolatedCount, isolatedCount ? "var(--c)" : "var(--d)"],
          ].map(([label, val, col]) => (
            <div key={label}>
              <div className="mono" style={{ fontSize: 10, color: "var(--d)", letterSpacing: "0.06em" }}>
                {label}
              </div>
              <div className="mono" style={{ fontSize: 15, fontWeight: 600, color: col }}>
                {val}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="mono"
            style={{
              fontSize: 11,
              padding: "4px 8px",
              border: "1px solid var(--l)",
              borderRadius: 4,
              color: s.exam ? "var(--m)" : "var(--d)",
            }}
          >
            ACADEMIC MODE: {s.exam ? "EXAM_PERIOD" : "NORMAL_TERM"}
          </span>
          <select
            aria-label="Jump to building"
            value={selectedBuildingId || ""}
            onChange={(e) => handleSelectBuilding(e.target.value || null)}
            style={{ minHeight: 32, fontSize: 12 }}
          >
            <option value="">Jump to building...</option>
            {catalog.buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>
          <button className="flex items-center gap-1" onClick={handleResetView} style={{ minHeight: 32 }}>
            <RotateCcw size={14} />
            Reset view
          </button>
        </div>
      </div>

      {/* Breadcrumb navigation */}
      <nav
        aria-label="Campus breadcrumb"
        className="p flex flex-wrap items-center gap-1"
        style={{ padding: "6px 12px", fontSize: 12 }}
      >
        <button
          style={{ minHeight: 26, padding: "0 8px", border: 0, fontWeight: !selectedBuilding ? 600 : 400 }}
          onClick={() => handleSelectBuilding(null)}
        >
          Campus
        </button>
        {selectedBuilding && (
          <>
            <ChevronRight size={14} style={{ color: "var(--d)" }} />
            <button
              style={{
                minHeight: 26,
                padding: "0 8px",
                border: 0,
                fontWeight: selectedBuilding && !selectedFloor ? 600 : 400,
              }}
              onClick={() => handleSelectBuilding(selectedBuilding.id)}
            >
              {selectedBuilding.name}
            </button>
          </>
        )}
        {selectedBuilding && selectedFloor && (
          <>
            <ChevronRight size={14} style={{ color: "var(--d)" }} />
            <button
              style={{
                minHeight: 26,
                padding: "0 8px",
                border: 0,
                fontWeight: selectedFloor && !selectedRoom ? 600 : 400,
              }}
              onClick={() => handleSelectFloor(selectedFloor)}
            >
              {getFloorLabel(selectedBuilding, selectedFloor)}
            </button>
          </>
        )}
        {selectedRoom && (
          <>
            <ChevronRight size={14} style={{ color: "var(--d)" }} />
            <button
              style={{
                minHeight: 26,
                padding: "0 8px",
                border: 0,
                fontWeight: selectedRoom && !selectedDevice ? 600 : 400,
              }}
              onClick={() => handleSelectRoom(selectedRoom.id)}
            >
              {selectedRoom.name}
            </button>
          </>
        )}
        {selectedDevice && (
          <>
            <ChevronRight size={14} style={{ color: "var(--d)" }} />
            <span className="mono" style={{ padding: "0 8px", fontWeight: 600, color: "var(--a)" }}>
              {selectedDevice.label}
            </span>
          </>
        )}
      </nav>

      {/* 3D Isometric Canvas + Right Drawer */}
      <div className="flex flex-wrap gap-4 items-start">
        <div className="flex-1 flex flex-col gap-2" style={{ minWidth: 320 }}>
          <div className="p" style={{ height: 560, position: "relative", overflow: "hidden" }}>
            <MapErrorBoundary fallback={webglFallback}>
              <Suspense
                fallback={<SplashScreen compact message="Loading 3D campus scene..." />}
              >
                <CampusScene
                  catalog={catalog}
                  devices={s.assets}
                  incidents={s.incidents}
                  buildingSecurity={buildingSecurity}
                  dark={dark}
                  exam={s.exam}
                  zoneFilter={zoneFilter}
                  selectedBuildingId={selectedBuildingId}
                  selectedFloor={selectedFloor}
                  selectedRoomId={selectedRoomId}
                  selectedDeviceId={selectedDeviceId}
                  hoveredBuildingId={hoveredBuildingId}
                  onHoverBuilding={setHoveredBuildingId}
                  onSelectBuilding={handleSelectBuilding}
                  onSelectFloor={handleSelectFloor}
                  onSelectRoom={handleSelectRoom}
                  onSelectDevice={setSelectedDeviceId}
                  hiddenTab={hiddenTab}
                  resetNonce={resetNonce}
                />
              </Suspense>
            </MapErrorBoundary>
          </div>

          {/* Bottom zone filter bar + discreet Dev Simulate toggle */}
          <div className="p flex flex-wrap items-center justify-between gap-2" style={{ padding: "8px 12px" }}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                ZONE FILTER
              </span>
              <div className="flex flex-wrap gap-1">
                {ZONE_FILTERS.map(([key, label]) => (
                  <button
                    key={key}
                    className={zoneFilter === key ? "go" : ""}
                    style={{ minHeight: 30, padding: "0 10px", fontSize: 12 }}
                    onClick={() => setZoneFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              aria-label="Toggle dev simulate panel"
              title="Demo simulator (Ctrl+Shift+D)"
              className="mono flex items-center gap-1"
              style={{ minHeight: 28, padding: "0 8px", fontSize: 11, color: "var(--d)" }}
              onClick={() => setDevOpen((prev) => !prev)}
            >
              <FlaskConical size={12} />
              Dev Sim
            </button>
          </div>

          {/* Hidden Dev Simulate Panel */}
          {devOpen && (
            <div className="p flex flex-wrap items-center justify-between gap-2" style={{ padding: "10px 12px" }}>
              <span className="mono" style={{ fontSize: 11, color: "var(--d)" }}>
                DEMO SIMULATOR (NO WAZUH REQUIRED)
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  style={{ minHeight: 30, fontSize: 12, borderColor: "var(--c)", color: "var(--c)" }}
                  onClick={() => onSimulate("usb_presidency")}
                >
                  Simulate USB exe on Presidency PC
                </button>
                <button style={{ minHeight: 30, fontSize: 12 }} onClick={() => onSimulate("lab_scan")}>
                  Simulate scan from Student Lab
                </button>
                <button
                  style={{ minHeight: 30, fontSize: 12, borderColor: "var(--m)", color: "var(--m)" }}
                  onClick={() => onSimulate("wifi_server")}
                >
                  Simulate Wi-Fi to Server scan
                </button>
                <button style={{ minHeight: 30, fontSize: 12 }} onClick={() => onSimulate("clear_active")}>
                  Clear incidents
                </button>
              </div>
            </div>
          )}
        </div>

        <CampusDrawer
          key={selectedBuildingId || "overview"}
          building={selectedBuilding}
          catalog={catalog}
          devices={s.assets}
          incidents={s.incidents}
          selectedFloor={selectedFloor}
          selectedRoomId={selectedRoomId}
          selectedDeviceId={selectedDeviceId}
          onSelectFloor={handleSelectFloor}
          onSelectRoom={handleSelectRoom}
          onSelectDevice={setSelectedDeviceId}
          onSaveDevice={onSaveDevice}
          onRemoveDevice={onRemoveDevice}
          onIsolate={onIsolate}
          onRollback={onRollback}
          onClose={() => handleSelectBuilding(null)}
        />
      </div>
    </div>
  );
}
