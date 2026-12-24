import PageHeader from "../components/shell/PageHeader";
import Logo from "../components/ui/Logo";

export default function NotFound({ path, onBackHome }) {
  return (
    <div className="flex flex-col">
      <PageHeader
        title="Page Not Found"
        subtitle="The requested route does not exist in this CampuShield console."
      />
      <div style={{ padding: "28px 20px" }}>
        <div
          className="p flex flex-col items-center justify-center gap-3"
          style={{ padding: "48px 24px", textAlign: "center" }}
        >
          <div style={{ color: "var(--d)", opacity: 0.25 }}>
            <Logo variant="mark" theme="mono" size={64} decorative />
          </div>
          <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: "var(--i)" }}>
            404
          </div>
          <p style={{ margin: 0, color: "var(--d)", maxWidth: 420 }}>
            No view matches <code>{path || "/unknown"}</code>. Return to the Overview dashboard to monitor campus alerts.
          </p>
          <button type="button" className="go" onClick={onBackHome}>
            Return to Overview
          </button>
        </div>
      </div>
    </div>
  );
}
