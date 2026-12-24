import SeverityPill from "./ui/SeverityPill";

export default function Verdict({ v, onDark = false }) {
  return <SeverityPill value={v} onDark={onDark} />;
}
