import { useEffect, useState } from "react";
import {
  Bell,
  Calendar,
  ChevronRight,
  Moon,
  Search,
  Sun,
  User,
} from "lucide-react";
import Logo from "../ui/Logo";
import SeverityPill from "../ui/SeverityPill";

export default function TopBar({
  view,
  subCrumb,
  api,
  live,
  exam,
  dark,
  incidents,
  onExamChange,
  onDarkChange,
  onOpenSearch,
  onNavigateIncident,
  onNavigate,
}) {
  const [bellOpen, setBellOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  const activeIncidents = incidents.filter((i) => i.status !== "rolled_back");

  useEffect(() => {
    const close = (e) => {
      if (e.key === "Escape") {
        setBellOpen(false);
        setUserOpen(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const connColor = !api ? "var(--sev-muted-on-dark)" : live ? "var(--o-on-dark)" : "var(--c-on-dark)";
  const connLabel = !api ? "Sample data" : live ? "Live" : "Disconnected";

  return (
    <header className="cs-topbar flex items-center justify-between gap-3">
      {/* Mobile-only brand logo (sidebar hidden <768px) + Breadcrumb */}
      <div className="flex items-center gap-2" style={{ fontSize: 13.5, minWidth: 0 }}>
        <a
          href="#overview"
          className="cs-topbar-mobile-brand"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("Overview");
          }}
          aria-label="CampuShield Overview"
          style={{ textDecoration: "none", borderRadius: 4 }}
        >
          <Logo variant="mark" theme="auto" size={30} />
        </a>
        <strong style={{ color: "var(--shell-fg)", fontWeight: 600 }}>{view}</strong>
        {subCrumb && (
          <>
            <ChevronRight size={13} style={{ color: "var(--shell-muted)" }} aria-hidden="true" />
            <span style={{ color: "var(--accent-on-dark)" }}>{subCrumb}</span>
          </>
        )}
      </div>

      {/* Global Search (Ctrl+K) */}
      <button
        type="button"
        className="btn-on-navy flex items-center justify-between gap-3"
        onClick={onOpenSearch}
        style={{ minWidth: 195, fontSize: 12.5, color: "var(--shell-muted)" }}
      >
        <span className="flex items-center gap-2">
          <Search size={14} aria-hidden="true" />
          Search incidents, IPs, assets...
        </span>
        <span
          className="mono"
          style={{
            fontSize: 10.5,
            padding: "1px 5px",
            borderRadius: 3,
            border: "1px solid var(--shell-border)",
            color: "var(--shell-fg)",
          }}
        >
          Ctrl+K
        </span>
      </button>

      {/* Right utility strip */}
      <div className="flex items-center gap-2" style={{ position: "relative" }}>
        <span className="chip chip-navy mono" style={{ fontSize: 11 }}>
          <span
            className={live || !api ? "cs-live-dot" : ""}
            aria-hidden="true"
            style={{ width: 7, height: 7, borderRadius: 9999, background: connColor }}
          />
          {connLabel}
        </span>

        <button
          type="button"
          className="btn-on-navy"
          aria-pressed={exam}
          title="Toggle Academic Mode (Normal / Exam)"
          onClick={() => onExamChange(!exam)}
          style={{
            fontSize: 12,
            borderColor: exam ? "var(--accent)" : "var(--shell-border)",
            color: exam ? "var(--accent-on-dark)" : "var(--shell-fg)",
          }}
        >
          <Calendar size={13} aria-hidden="true" />
          <span>Mode: {exam ? "Exam" : "Normal"}</span>
        </button>

        <button
          type="button"
          className="btn-on-navy"
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          title={dark ? "Light theme" : "Dark theme"}
          onClick={() => onDarkChange(!dark)}
          style={{ padding: "0 9px" }}
        >
          {dark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {/* Notifications */}
        <div style={{ position: "relative" }}>
          <button
            type="button"
            className="btn-on-navy"
            aria-label={`Notifications (${activeIncidents.length} active)`}
            onClick={() => {
              setBellOpen((o) => !o);
              setUserOpen(false);
            }}
            style={{ padding: "0 9px" }}
          >
            <Bell size={15} />
            {activeIncidents.length > 0 && (
              <span
                className="mono"
                style={{
                  fontSize: 10.5,
                  padding: "0 5px",
                  borderRadius: 9999,
                  background: "var(--c-on-dark)",
                  color: "var(--navy-deep)",
                  fontWeight: 700,
                }}
              >
                {activeIncidents.length}
              </span>
            )}
          </button>

          {bellOpen && (
            <div
              className="p-navy flex flex-col gap-2"
              style={{
                position: "absolute",
                right: 0,
                top: 40,
                width: 310,
                padding: 12,
                zIndex: 55,
              }}
            >
              <div className="section-label-dark">Active Incidents ({activeIncidents.length})</div>
              {activeIncidents.length === 0 ? (
                <div style={{ color: "var(--shell-muted)", fontSize: 12.5 }}>All clear. No open incidents.</div>
              ) : (
                activeIncidents.slice(0, 5).map((inc) => (
                  <button
                    key={inc.id}
                    type="button"
                    className="btn-on-navy text-left flex flex-col items-start gap-1"
                    style={{ padding: 8, width: "100%" }}
                    onClick={() => {
                      onNavigateIncident(inc.id);
                      setBellOpen(false);
                    }}
                  >
                    <SeverityPill value={inc.severity} onDark />
                    <span style={{ fontSize: 12.5 }}>{inc.title}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* User menu */}
        <div style={{ position: "relative" }}>
          <button
            type="button"
            className="btn-on-navy"
            aria-label="User menu"
            onClick={() => {
              setUserOpen((o) => !o);
              setBellOpen(false);
            }}
            style={{ fontSize: 12.5 }}
          >
            <User size={14} />
            <span>Admin</span>
          </button>
          {userOpen && (
            <div
              className="p-navy flex flex-col gap-1"
              style={{
                position: "absolute",
                right: 0,
                top: 40,
                width: 190,
                padding: 8,
                zIndex: 55,
              }}
            >
              <div style={{ padding: "4px 8px", fontSize: 12, color: "var(--shell-muted)" }}>
                Campus Duty Officer
              </div>
              <button
                type="button"
                className="btn-on-navy"
                style={{ justifyContent: "flex-start" }}
                onClick={() => {
                  onNavigate("Settings");
                  setUserOpen(false);
                }}
              >
                Settings &amp; Theme
              </button>
              <button
                type="button"
                className="btn-on-navy"
                style={{ justifyContent: "flex-start" }}
                onClick={() => {
                  onNavigate("Safeguards");
                  setUserOpen(false);
                }}
              >
                Safeguards &amp; Allowlist
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
