import { useEffect } from "react";
import { OctagonAlert, X } from "lucide-react";

export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        background: "var(--shadow-overlay)",
      }}
      onClick={onCancel}
    >
      <div
        className="p flex flex-col gap-3"
        style={{ width: "min(440px, 96vw)", padding: 18 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            {destructive && <OctagonAlert size={18} style={{ color: "var(--c)" }} />}
            <strong style={{ fontSize: 16 }}>{title}</strong>
          </div>
          <button
            type="button"
            className="btn-ghost"
            aria-label="Close modal"
            onClick={onCancel}
            style={{ minHeight: 28, padding: "0 6px" }}
          >
            <X size={15} />
          </button>
        </div>
        <p style={{ color: "var(--d)", margin: 0 }}>{description}</p>
        <div className="flex justify-end gap-2" style={{ marginTop: 6 }}>
          <button type="button" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className={destructive ? "btn-danger" : "go"} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
