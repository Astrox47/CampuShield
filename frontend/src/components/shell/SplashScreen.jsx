import Logo from "../ui/Logo";

export default function SplashScreen({ message = "Initializing CampuShield workspace...", compact = false }) {
  return (
    <div
      className="p-navy flex flex-col items-center justify-center gap-4"
      style={{
        minHeight: compact ? 380 : "100vh",
        width: "100%",
        padding: 32,
        borderRadius: compact ? "var(--radius-md)" : 0,
        border: compact ? "1px solid var(--shell-border)" : 0,
      }}
    >
      <Logo variant="full" theme="dark" size={56} />
      <div className="mono" style={{ fontSize: 12, color: "var(--shell-muted)", letterSpacing: "0.04em" }}>
        {message}
      </div>
    </div>
  );
}
