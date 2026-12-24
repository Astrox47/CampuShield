import Logo from "./Logo";

export default function EmptyState({ title, description, action }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2"
      style={{ padding: "32px 20px", textAlign: "center" }}
    >
      <div style={{ color: "var(--d)", opacity: 0.28 }}>
        <Logo variant="mark" theme="mono" size={44} decorative />
      </div>
      {title && <strong style={{ fontSize: 14, color: "var(--i)" }}>{title}</strong>}
      {description && (
        <p style={{ margin: 0, maxWidth: 420, color: "var(--d)", fontSize: 13 }}>{description}</p>
      )}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}
