import { useEffect } from "react";
import { X } from "lucide-react";

export default function SlideOverDrawer({ open, title, subtitle, onClose, width = 480, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        display: "flex",
        justifyContent: "flex-end",
        background: "var(--shadow-overlay)",
      }}
      onClick={onClose}
    >
      <div
        className="flex flex-col"
        style={{
          width: `min(${width}px, 96vw)`,
          height: "100%",
          background: "var(--bg)",
          color: "var(--i)",
          borderLeft: "1px solid var(--l)",
          boxShadow: "var(--shadow-drawer)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3"
          style={{
            background: "var(--shell-bg)",
            color: "var(--shell-fg)",
            borderBottom: "1px solid var(--shell-border)",
            padding: "14px 18px",
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{title}</div>
            {subtitle && (
              <div style={{ fontSize: 12, color: "var(--shell-muted)", marginTop: 2 }}>{subtitle}</div>
            )}
          </div>
          <button
            type="button"
            className="btn-on-navy"
            aria-label="Close drawer"
            onClick={onClose}
            style={{ minHeight: 30, padding: "0 8px" }}
          >
            <X size={15} />
          </button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>{children}</div>
      </div>
    </div>
  );
}
