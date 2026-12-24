// Leave empty to show labelled sample data. Set VITE_API_URL in .env to use the real backend.
export const API = import.meta.env.VITE_API_URL || "";

export async function call(path, method = "GET", body) {
  const r = await fetch(API + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error(data?.detail || `Request failed (${r.status})`);
  return data;
}
