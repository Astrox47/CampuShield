import { Plus } from "lucide-react";

export default function FabButton({ label, onClick }) {
  return (
    <button
      type="button"
      className="go cs-fab"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <Plus size={22} aria-hidden="true" />
    </button>
  );
}
