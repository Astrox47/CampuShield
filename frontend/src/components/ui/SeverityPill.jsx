import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Lock,
  MinusCircle,
  OctagonAlert,
  WifiOff,
} from "lucide-react";

const META = {
  critical: { label: "Critical", color: "var(--c)", onDarkColor: "var(--c-on-dark)", Icon: OctagonAlert },
  high: { label: "High", color: "var(--c)", onDarkColor: "var(--c-on-dark)", Icon: OctagonAlert },
  medium: { label: "Medium", color: "var(--m)", onDarkColor: "var(--m-on-dark)", Icon: AlertTriangle },
  low: { label: "Low", color: "var(--o)", onDarkColor: "var(--o-on-dark)", Icon: Info },
  suppressed: { label: "Suppressed", color: "var(--sev-muted)", onDarkColor: "var(--sev-muted-on-dark)", Icon: MinusCircle },
  info: { label: "Info", color: "var(--sev-muted)", onDarkColor: "var(--sev-muted-on-dark)", Icon: Info },
  isolated: { label: "Isolated", color: "var(--c)", onDarkColor: "var(--c-on-dark)", Icon: Lock },
  open: { label: "Open", color: "var(--m)", onDarkColor: "var(--m-on-dark)", Icon: AlertTriangle },
  rolled_back: { label: "Rolled back", color: "var(--o)", onDarkColor: "var(--o-on-dark)", Icon: CheckCircle2 },
  online: { label: "Online", color: "var(--o)", onDarkColor: "var(--o-on-dark)", Icon: CheckCircle2 },
  offline: { label: "Offline", color: "var(--sev-muted)", onDarkColor: "var(--sev-muted-on-dark)", Icon: WifiOff },
};

export default function SeverityPill({ value, label: customLabel, onDark = false }) {
  const key = String(value || "info").toLowerCase();
  const meta = META[key] || META.info;
  const fg = onDark ? meta.onDarkColor : meta.color;
  const baseBg = onDark ? "var(--navy)" : "var(--sev-pill-base)";
  const { Icon } = meta;
  const text = customLabel || meta.label;

  return (
    <span
      className="mono"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "2px 8px",
        borderRadius: 9999,
        fontSize: 11,
        fontWeight: 600,
        lineHeight: 1.35,
        whiteSpace: "nowrap",
        color: fg,
        border: `1px solid color-mix(in srgb, ${fg} 42%, transparent)`,
        background: `color-mix(in srgb, ${fg} 12%, ${baseBg})`,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 6,
          height: 6,
          borderRadius: 9999,
          background: fg,
          flexShrink: 0,
        }}
      />
      <Icon size={11} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
