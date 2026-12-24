export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="cs-page-header flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 style={{ fontSize: 19, fontWeight: 600, margin: 0, lineHeight: 1.25 }}>{title}</h1>
        {subtitle && (
          <p style={{ margin: "3px 0 0", fontSize: 13, color: "var(--shell-muted)" }}>{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
