import brand from "../data/brandPaths.json" with { type: "json" };

function escHtml(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function readBrandPalette() {
  const cs = typeof document !== "undefined" ? document.querySelector(".cs") || document.documentElement : null;
  const styles = cs && typeof getComputedStyle === "function" ? getComputedStyle(cs) : null;
  const getVar = (name, fallback) => styles?.getPropertyValue(name)?.trim() || fallback;

  return {
    navy: getVar("--navy", "navy"),
    ivory: getVar("--ivory", "ivory"),
    ivoryRaised: getVar("--ivory-raised", "white"),
    ivoryBorder: getVar("--ivory-border", "silver"),
    muted: getVar("--navy-muted", "slategray"),
    markNavy: getVar("--brand-mark-navy", "navy"),
    markGold: getVar("--brand-mark-gold", "tan"),
  };
}

function buildInlineFullLogoSvg(pal, widthPx = 210) {
  const heightPx = Math.round((widthPx * brand.fullH) / brand.fullW);
  const gold = brand.goldPaths
    .map((p) => `<path d="${p.d}"${p.transform ? ` transform="${p.transform}"` : ""} fill="${pal.markGold}" />`)
    .join("");
  const navy = brand.navyPaths
    .map((p) => `<path d="${p.d}"${p.transform ? ` transform="${p.transform}"` : ""} fill="${pal.markNavy}" />`)
    .join("");
  const glyphs = brand.wordGlyphs
    .map((g) => `<path d="${g.d}" transform="${g.transform}" fill="${pal.markNavy}" />`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${brand.fullViewBox}" width="${widthPx}" height="${heightPx}" role="img" aria-label="CampuShield">
    <g transform="${brand.fullMarkTransform}">${gold}${navy}</g>
    <g>${glyphs}</g>
  </svg>`;
}

export function buildIncidentTicketHtml(incident, getName) {
  const pal = readBrandPalette();
  const eventsRows = (incident.events || [])
    .map(
      (ev) => `<tr>
        <td><code>${escHtml(ev.time)}</code></td>
        <td>${escHtml(ev.verdict)}</td>
        <td><code>${escHtml(ev.wazuh?.rule_id || "—")}</code></td>
        <td>${escHtml(ev.wazuh?.description || ev.reason)}</td>
      </tr>`
    )
    .join("");

  const auditRows = (incident.audit || [])
    .map((a) => `<li><code>${escHtml(a.time)}</code> — <strong>${escHtml(a.action)}</strong></li>`)
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>INC-${String(incident.id).padStart(4, "0")} · CampuShield Ticket</title>
  <style>
    body { font-family: Roboto, system-ui, sans-serif; color: ${pal.navy}; background: ${pal.ivory}; margin: 32px; line-height: 1.5; }
    .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid ${pal.navy}; padding-bottom: 14px; margin-bottom: 20px; }
    .card { background: ${pal.ivoryRaised}; border: 1px solid ${pal.ivoryBorder}; border-radius: 6px; padding: 16px; margin-bottom: 16px; }
    .label { font-family: monospace; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: ${pal.muted}; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { text-align: left; padding: 8px; border-bottom: 1px solid ${pal.ivoryBorder}; font-size: 13px; }
    code, pre { font-family: "IBM Plex Mono", monospace; font-size: 12px; }
    @media print { body { margin: 16px; background: white; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div>${buildInlineFullLogoSvg(pal, 210)}</div>
    <div style="text-align:right">
      <div class="label">Incident Ticket Export</div>
      <strong>INC-${String(incident.id).padStart(4, "0")} · ${escHtml(String(incident.severity || "").toUpperCase())}</strong>
    </div>
  </div>
  <div class="card">
    <div class="label">Title &amp; Status</div>
    <h1 style="font-size:18px;margin:4px 0 8px;">${escHtml(incident.title)}</h1>
    <p style="margin:0;">Status: <strong>${escHtml(incident.status)}</strong> · Source: <code>${escHtml(getName(incident.src_ip))} (${escHtml(incident.src_ip)})</code> → Target: <code>${escHtml(getName(incident.dst_ip))} (${escHtml(incident.dst_ip)})</code></p>
  </div>
  <div class="card">
    <div class="label">Sysadmin Translation</div>
    <p><strong>What happened:</strong> ${escHtml(incident.what)}</p>
    <p><strong>Campus impact:</strong> ${escHtml(incident.impact)}</p>
    <p style="margin-bottom:0;"><strong>What to do:</strong> ${escHtml(incident.action)}</p>
  </div>
  <div class="card">
    <div class="label">Related Events (${(incident.events || []).length})</div>
    <table>
      <thead><tr><th>Time</th><th>Verdict</th><th>Rule</th><th>Description</th></tr></thead>
      <tbody>${eventsRows || '<tr><td colspan="4">None recorded.</td></tr>'}</tbody>
    </table>
  </div>
  <div class="card">
    <div class="label">Containment Audit Trail</div>
    <ul>${auditRows || "<li>No containment actions recorded.</li>"}</ul>
    ${incident.ruleset ? `<div class="label" style="margin-top:12px;">Saved Firewall Snapshot</div><pre>${escHtml(incident.ruleset)}</pre>` : ""}
  </div>
</body>
</html>`;
}

export function downloadIncidentTicket(incident, getName) {
  const html = buildIncidentTicketHtml(incident, getName);
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `campushield-incident-${incident.id}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
