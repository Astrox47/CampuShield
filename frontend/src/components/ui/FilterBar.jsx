import { useState } from "react";
import { Filter, Plus, X } from "lucide-react";

const OPERATORS = [
  { id: "equals", label: "is" },
  { id: "not_equals", label: "is not" },
  { id: "contains", label: "contains" },
];

export function applyFilterChips(items, chips, fieldGetters, searchQuery = "", searchGetter) {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (q && searchGetter) {
      const hay = String(searchGetter(item) || "").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    for (const chip of chips) {
      const getter = fieldGetters[chip.key];
      if (!getter) continue;
      const actual = String(getter(item) ?? "").toLowerCase();
      const target = String(chip.value ?? "").toLowerCase();
      if (chip.op === "equals" && actual !== target) return false;
      if (chip.op === "not_equals" && actual === target) return false;
      if (chip.op === "contains" && !actual.includes(target)) return false;
    }
    return true;
  });
}

export default function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  fields,
  chips,
  onAddChip,
  onRemoveChip,
  onClearAll,
  rightSlot,
}) {
  const [adding, setAdding] = useState(false);
  const [key, setKey] = useState(fields[0]?.key || "");
  const [op, setOp] = useState("equals");
  const [val, setVal] = useState("");

  const activeField = fields.find((f) => f.key === key) || fields[0];

  const handleAdd = (e) => {
    e.preventDefault();
    if (!activeField) return;
    const trimmed = String(val).trim();
    if (!trimmed) return;
    onAddChip({ id: `${Date.now()}-${Math.random()}`, key: activeField.key, label: activeField.label, op, value: trimmed });
    setVal("");
    setAdding(false);
  };

  return (
    <div className="p flex flex-col gap-2" style={{ padding: "10px 12px" }}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 flex items-center gap-2" style={{ minWidth: 200 }}>
          <input
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{ width: "100%" }}
          />
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          aria-expanded={adding}
          style={{ fontSize: 12.5 }}
        >
          <Plus size={14} />
          Add filter
        </button>

        {(chips.length > 0 || search) && (
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              onSearchChange("");
              onClearAll();
            }}
            style={{ fontSize: 12.5 }}
          >
            Clear all
          </button>
        )}

        {rightSlot}
      </div>

      {adding && activeField && (
        <form className="flex flex-wrap items-center gap-2" style={{ paddingTop: 4 }} onSubmit={handleAdd}>
          <Filter size={13} style={{ color: "var(--d)" }} aria-hidden="true" />
          <select
            aria-label="Filter field"
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setVal("");
            }}
            style={{ fontSize: 12.5 }}
          >
            {fields.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
              </option>
            ))}
          </select>
          <select aria-label="Filter operator" value={op} onChange={(e) => setOp(e.target.value)} style={{ fontSize: 12.5 }}>
            {OPERATORS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          {activeField.options ? (
            <select aria-label="Filter value" value={val} onChange={(e) => setVal(e.target.value)} style={{ fontSize: 12.5 }}>
              <option value="">Select value...</option>
              {activeField.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              aria-label="Filter value"
              placeholder="Value..."
              value={val}
              onChange={(e) => setVal(e.target.value)}
              style={{ fontSize: 12.5 }}
            />
          )}
          <button type="submit" className="go" style={{ fontSize: 12.5 }}>
            Apply
          </button>
          <button type="button" onClick={() => setAdding(false)} style={{ fontSize: 12.5 }}>
            Cancel
          </button>
        </form>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((c) => {
            const opLabel = OPERATORS.find((o) => o.id === c.op)?.label || c.op;
            return (
              <span key={c.id} className="chip">
                <span style={{ color: "var(--d)" }}>{c.label}</span>
                <span className="mono" style={{ fontSize: 10.5, color: "var(--d)" }}>
                  {opLabel}
                </span>
                <strong>{c.value}</strong>
                <button
                  type="button"
                  className="btn-ghost"
                  aria-label={`Remove filter ${c.label} ${c.value}`}
                  onClick={() => onRemoveChip(c.id)}
                  style={{ minHeight: 18, padding: 2, borderRadius: 2 }}
                >
                  <X size={11} />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
