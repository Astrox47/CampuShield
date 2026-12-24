import { AlertTriangle, CheckCircle2, Info, OctagonAlert, X } from "lucide-react";

const TONE = {
  success: { color: "var(--o-on-dark)", Icon: CheckCircle2 },
  error: { color: "var(--c-on-dark)", Icon: OctagonAlert },
  warning: { color: "var(--m-on-dark)", Icon: AlertTriangle },
  info: { color: "var(--shell-fg)", Icon: Info },
};

export default function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-2"
      style={{ position: "fixed", right: 20, bottom: 82, zIndex: 80, maxWidth: 360 }}
    >
      {toasts.map((t) => {
        const meta = TONE[t.tone] || TONE.info;
        const { Icon } = meta;
        return (
          <div
            key={t.id}
            role="status"
            className="p-navy flex items-start justify-between gap-3"
            style={{
              padding: "10px 12px",
              borderLeft: `3px solid ${meta.color}`,
            }}
          >
            <div className="flex items-start gap-2">
              <Icon size={15} style={{ color: meta.color, marginTop: 2, flexShrink: 0 }} />
              <span style={{ fontSize: 13 }}>{t.message}</span>
            </div>
            <button
              type="button"
              className="btn-on-navy"
              aria-label="Dismiss notification"
              onClick={() => onDismiss(t.id)}
              style={{ minHeight: 22, padding: 2, border: 0, background: "transparent" }}
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
