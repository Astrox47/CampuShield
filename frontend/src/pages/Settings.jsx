import { useState } from "react";
import { Calendar, Eye, Moon, RotateCcw, Server, Sun } from "lucide-react";
import { API } from "../api";
import PageHeader from "../components/shell/PageHeader";
import ConfirmModal from "../components/ui/ConfirmModal";
import Logo from "../components/ui/Logo";
import SeverityPill from "../components/ui/SeverityPill";

export default function Settings({ s, live, dark, onDarkChange, onExamChange, onResetSeed, onPreviewSplash }) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Settings"
        subtitle="Theme polarity, academic calendar mode, sensor connectivity, and demo dataset controls."
      />

      <div className="grid gap-4" style={{ padding: "16px 20px", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))" }}>
        <section className="p flex flex-col gap-3" style={{ padding: 18 }}>
          <div className="section-label">Official Brand Identity</div>
          <div style={{ padding: "6px 0" }}>
            <Logo variant="full" theme="auto" size={38} />
          </div>
          <p style={{ margin: 0, color: "var(--d)" }}>
            CampuShield automatically adapts its emblem between full-color (on Warm Ivory) and reversed ivory/amber (on Dark Navy).
          </p>
          <div>
            <button type="button" onClick={onPreviewSplash}>
              <Eye size={14} /> Preview Splash Screen
            </button>
          </div>
        </section>

        <section className="p flex flex-col gap-3" style={{ padding: 18 }}>
          <div className="section-label">Appearance</div>
          <p style={{ margin: 0, color: "var(--d)" }}>
            Light mode uses Warm Ivory (60%) with Dark Navy shell (30%) and Golden Amber chrome (10%). Dark mode switches to Navy-dominant surfaces and switches the 3D campus map to night view.
          </p>
          <div>
            <button type="button" className="go" onClick={() => onDarkChange(!dark)}>
              {dark ? <Sun size={14} /> : <Moon size={14} />}
              Switch to {dark ? "Light (Ivory)" : "Dark (Navy)"} theme
            </button>
          </div>
        </section>

        <section className="p flex flex-col gap-3" style={{ padding: 18 }}>
          <div className="section-label">Academic Calendar Mode</div>
          <p style={{ margin: 0, color: "var(--d)" }}>
            During Exam Period, SSH password guessing on core or admin servers escalates immediately to Critical.
          </p>
          <div className="flex items-center gap-2">
            <span className="chip">Current: {s.exam ? "EXAM_PERIOD" : "NORMAL_TERM"}</span>
            <button type="button" className="go" onClick={() => onExamChange(!s.exam)}>
              <Calendar size={14} />
              Set to {s.exam ? "Normal Term" : "Exam Period"}
            </button>
          </div>
        </section>

        <section className="p flex flex-col gap-3" style={{ padding: 18 }}>
          <div className="section-label flex items-center gap-1.5">
            <Server size={13} /> Backend &amp; Stream Status
          </div>
          <div className="flex flex-col gap-2" style={{ fontSize: 13 }}>
            <div className="flex justify-between" style={{ borderTop: "1px solid var(--l)", paddingTop: 6 }}>
              <span style={{ color: "var(--d)" }}>API URL</span>
              <code>{API || "Sample mode (offline)"}</code>
            </div>
            <div className="flex justify-between" style={{ borderTop: "1px solid var(--l)", paddingTop: 6 }}>
              <span style={{ color: "var(--d)" }}>SSE Stream</span>
              <SeverityPill
                value={!API ? "info" : live ? "online" : "critical"}
                label={!API ? "Local demo" : live ? "Connected" : "Disconnected"}
              />
            </div>
            <div className="flex justify-between" style={{ borderTop: "1px solid var(--l)", paddingTop: 6 }}>
              <span style={{ color: "var(--d)" }}>Assets loaded</span>
              <code>{s.assets.length}</code>
            </div>
          </div>
        </section>

        <section className="p flex flex-col gap-3" style={{ padding: 18 }}>
          <div className="section-label">Demo Dataset</div>
          <p style={{ margin: 0, color: "var(--d)" }}>
            Restore the built-in campus buildings, rooms, and seeded devices back to defaults.
          </p>
          <div>
            <button type="button" className="btn-danger-outline" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={14} /> Restore seed dataset
            </button>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={confirmReset}
        destructive
        title="Restore Seed Dataset"
        description="Reset all local buildings, rooms, and sample devices back to the default CampuShield seed?"
        confirmLabel="Restore seed"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetSeed();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
