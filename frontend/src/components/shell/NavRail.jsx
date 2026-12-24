import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  LayoutDashboard,
  LockKeyhole,
  Server,
  Settings,
  TerminalSquare,
} from "lucide-react";
import Logo from "../ui/Logo";

const NAV_ITEMS = [
  { id: "Overview", label: "Overview", Icon: LayoutDashboard },
  { id: "Triage", label: "Triage", Icon: Activity },
  { id: "Incidents", label: "Incidents", Icon: AlertTriangle },
  { id: "Assets", label: "Assets", Icon: Server },
  { id: "Safeguards", label: "Safeguards", Icon: LockKeyhole },
  { id: "Telemetry", label: "Telemetry", Icon: TerminalSquare },
  { id: "Settings", label: "Settings", Icon: Settings },
];

export default function NavRail({ view, setView, openIncidentsCount }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      className={`cs-rail flex flex-col ${expanded ? "expanded" : ""}`}
      aria-label="Primary navigation"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setExpanded(false);
        }
      }}
    >
      <button
        type="button"
        className="rail-brand-btn"
        onClick={() => setView("Overview")}
        aria-label="CampuShield Overview"
      >
        {expanded ? (
          <Logo variant="full" theme="auto" size={34} decorative />
        ) : (
          <Logo variant="mark" theme="auto" size={30} decorative />
        )}
      </button>

      <nav className="flex flex-col flex-1" style={{ paddingTop: 8 }}>
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = view === id;
          return (
            <button
              key={id}
              type="button"
              className={`rail-item ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}
              title={label}
              onClick={() => setView(id)}
            >
              <Icon
                size={18}
                aria-hidden="true"
                style={{ flexShrink: 0, color: active ? "var(--accent-on-dark)" : "inherit" }}
              />
              {expanded && (
                <span className="rail-label flex items-center justify-between flex-1">
                  <span>{label}</span>
                  {id === "Incidents" && openIncidentsCount > 0 && (
                    <span
                      className="mono"
                      style={{
                        fontSize: 10.5,
                        padding: "1px 6px",
                        borderRadius: 9999,
                        background: "var(--c-on-dark)",
                        color: "var(--navy-deep)",
                        fontWeight: 700,
                      }}
                    >
                      {openIncidentsCount}
                    </span>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
