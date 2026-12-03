import { Incident, Site, SiteMonitoringData } from './types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateReport(s: Incident, retentionDays = 90) {
  const safeId = escapeHtml(s.id);
  const safeSite = escapeHtml(s.siteName || '—');
  const safeClass = escapeHtml(s.classification);
  const safeTime = escapeHtml(s.time || new Date().toLocaleString());
  const safeMerkle = escapeHtml(s.merkleRoot || 'MRK-EDGE-SEALED');
  const safeHash = escapeHtml(s.sha256Digest || 'Pending capture seal');
  const safeGap = escapeHtml(s.gapNote || 'Inferred steps explicitly separated in Gap Ledger.');

  const formattedNarrative = s.narrative
    .replace(/<div class="(?:hbox|highlight-box)">/g, '<div class="highlight-box">')
    .replace(/<\/div>/g, '</div>');

  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>CPSL Sealed Evidence Pack — ${safeId}</title>
<style>
body{font-family:'Segoe UI',sans-serif;margin:0;padding:40px;color:#1a1a2e;background:#fff;font-size:13px;}
.header{display:flex;align-items:center;gap:16px;margin-bottom:28px;padding-bottom:18px;border-bottom:3px solid #1a7fe8;}
.logo{width:48px;height:48px;background:#1a7fe8;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;color:#fff;}
h1{margin:0;font-size:21px;font-weight:800;}
h2{font-size:15px;font-weight:700;margin:22px 0 10px;color:#1a1a2e;border-bottom:1px solid #e5e7eb;padding-bottom:6px;}
.badge{display:inline-block;padding:3px 10px;border-radius:4px;font-size:11px;font-weight:700;margin-left:8px;}
.critical{background:#fee2e2;color:#991b1b;}
.high{background:#fef3c7;color:#92400e;}
.medium{background:#dbeafe;color:#1e40af;}
.tag-o{display:inline-block;background:#dcfce7;color:#166534;font-size:9px;font-weight:800;padding:1px 6px;border-radius:3px;}
.tag-i{display:inline-block;background:#ede9fe;color:#5b21b6;font-size:9px;font-weight:800;padding:1px 6px;border-radius:3px;}
table{width:100%;border-collapse:collapse;margin-bottom:16px;}
td,th{padding:8px 12px;border:1px solid #e5e7eb;text-align:left;font-size:12px;}
th{background:#f9fafb;font-weight:700;color:#374151;}
.narrative{background:#f9fafb;border-left:3px solid #1a7fe8;padding:16px;border-radius:0 8px 8px 0;font-size:13px;line-height:1.75;margin-bottom:16px;}
.highlight-box{background:#eff6ff;border-left:3px solid #1a7fe8;padding:8px 12px;margin:10px 0;border-radius:0 6px 6px 0;}
.seal-box{background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:14px;font-family:ui-monospace,monospace;font-size:11px;margin-bottom:16px;}
.chain{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;}
.chain-ev{border:1px solid #e5e7eb;border-radius:6px;padding:10px 12px;min-width:155px;max-width:210px;font-size:11px;}
.chain-ev.cctv{border-top:3px solid #3b82f6;}
.chain-ev.access{border-top:3px solid #22c55e;}
.chain-ev.machine{border-top:3px solid #f59e0b;}
.chain-ev.network{border-top:3px solid #ef4444;}
.domain{font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#6b7280;margin-bottom:3px;}
.step{display:flex;gap:8px;margin-bottom:8px;align-items:flex-start;}
.sn{width:22px;height:22px;border-radius:50%;background:#1a7fe8;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:900;flex-shrink:0;}
.footer{margin-top:36px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:11px;color:#64748b;display:flex;justify-content:space-between;}
@media print{.no-print{display:none;}}
</style></head><body>
<div class="header">
  <div class="logo">CP</div>
  <div>
    <h1>CPSL Evidence Pack &amp; Incident Report <span class="badge ${escapeHtml(s.severity)}">${escapeHtml(s.severity.toUpperCase())}</span></h1>
    <div style="color:#6b7280;font-size:12px">Cyber-Physical Security Layer — Incident Reconstruction Engine (IRE · TRL 4 Prototype)</div>
  </div>
</div>

<button class="no-print" onclick="window.print()" style="background:#1a7fe8;color:#fff;border:none;border-radius:6px;padding:8px 20px;font-weight:700;cursor:pointer;margin-bottom:20px;font-size:13px;">🖨 Print / Save as PDF</button>

<h2>1. Incident Details</h2>
<table>
  <tr><th>Chain ID</th><td>${safeId}</td><th>Severity</th><td><span class="badge ${escapeHtml(s.severity)}">${escapeHtml(s.severity.toUpperCase())}</span></td></tr>
  <tr><th>Site</th><td>${safeSite}</td><th>Classification</th><td>${safeClass}</td></tr>
  <tr><th>Date / Time</th><td>${safeTime}</td><th>Chain Confidence</th><td>${s.confidence}%</td></tr>
  <tr><th>Steps Correlated</th><td>${s.chain.length}</td><th>Processing Latency</th><td>${s.latency}ms</td></tr>
  <tr><th>Gap Ledger Entries</th><td>${s.gapsFilled} (${safeGap})</td><th>Manager Feedback</th><td>${escapeHtml((s.rating || 'Pending review').toUpperCase())}</td></tr>
</table>

<h2>2. Stage A — Capture-Time Integrity Seal</h2>
<div class="seal-box">
  <div><strong>Hourly Merkle Root:</strong> ${safeMerkle}</div>
  <div style="margin-top:4px;word-break:break-all;"><strong>SHA-256 Digest:</strong> ${safeHash}</div>
  <div style="margin-top:4px;color:#475569;">Aligned with ISO/IEC 27037 &amp; BS 10008 principles · Edge-only video &amp; raw logs (UK GDPR data minimisation)</div>
</div>

<h2>3. Stage D — Constrained Narrative (Observed [O] vs Inferred [I])</h2>
<div class="narrative">${formattedNarrative}</div>

<h2>4. Stage B &amp; C — Clock-Reconciled Suspicion Chain &amp; Gap Ledger</h2>
<div class="chain">
  ${s.chain
    .map(
      (e, i) => `
    ${i > 0 ? '<div style="font-size:20px;color:#8b5cf6;line-height:46px">→</div>' : ''}
    <div class="chain-ev ${escapeHtml(e.domain)}">
      <div class="domain">${escapeHtml(e.domain)} · <span class="${e.evidenceTag === 'I' ? 'tag-i' : 'tag-o'}">${e.evidenceTag === 'I' ? 'INFERRED [I]' : 'OBSERVED [O]'}</span></div>
      <div style="font-weight:600;margin-top:4px">${escapeHtml(e.label)}</div>
      <div style="color:#6b7280;margin-top:3px">${escapeHtml(e.detail).replace(/\n/g, '<br>')}</div>
      ${e.evidenceId ? `<div style="color:#475569;margin-top:3px;font-size:10px">Evidence: ${escapeHtml(e.evidenceId)}</div>` : ''}
      <div style="color:#8b5cf6;font-weight:700;margin-top:3px;font-size:10px">Conf: ${e.conf}%</div>
    </div>`
    )
    .join('')}
</div>

<h2>5. Evaluation Protocol Targets (TRL 4 Prototype — Pre-Pilot)</h2>
<table>
  <tr><th>Clock Reconciliation Target</th><td>≤ 1s median residual error (±5 min drift)</td><th>Event Linking Target</th><td>Precision ≥ 0.85 / Recall ≥ 0.75</td></tr>
  <tr><th>Calibration Target (ECE)</th><td>≤ 5% expected calibration error</td><th>Narrative Integrity</th><td>100% sentences tied to evidence IDs</td></tr>
  <tr><th>Data Leaves Site</th><td>Never — raw video &amp; packet payloads stay on edge</td><th>Retention Enforced</th><td>${retentionDays} days metadata / 36 months evidence packs</td></tr>
</table>

<h2>6. Recommended Response Actions</h2>
${s.response
  .map((r, i) => {
    const doneAt = s.completedActions?.[i];
    return `<div class="step"><div class="sn">${i + 1}</div><div>${escapeHtml(r)}${
      doneAt ? ` <strong style="color:#16a34a">[Completed at ${escapeHtml(doneAt)}]</strong>` : ''
    }</div></div>`;
  })
  .join('')}

<div class="footer">
  <div>CPSL — Cyber-Physical Security Layer Ltd &nbsp;·&nbsp; UK GDPR Edge Processing &nbsp;·&nbsp; Muhammad Ashhar &amp; Muhammad Asil Shahzad</div>
  <div>Pack generated: ${escapeHtml(new Date().toLocaleString())}</div>
</div>
</body></html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (win) setTimeout(() => win.print(), 800);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function generateInsurerReport(site: Site, siteData: SiteMonitoringData, incidents: Incident[]): void {
  const siteIncidents = incidents.filter(inc => inc.siteId === site.id);
  const activeDomains = (['cctv', 'access', 'machine', 'network'] as const).filter(d => site.sources[d]);
  const clockReadyCount = siteData.clockProfiles.filter(c => c.reconciled).length;
  const criticalCount = siteIncidents.filter(i => i.severity === 'critical').length;
  const highCount = siteIncidents.filter(i => i.severity === 'high').length;
  const openCount = siteIncidents.filter(i => !i.rating).length;

  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Insurer Risk & Claims Evidence Report — ${escapeHtml(site.name)}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; padding: 38px; line-height: 1.5; max-width: 920px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0f172a; padding-bottom: 18px; margin-bottom: 24px; }
  .logo { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
  .sub { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; margin-top: 2px; }
  .badge { background: #1e40af; color: #fff; font-size: 11px; font-weight: 700; padding: 5px 12px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
  .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 22px; }
  .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; }
  .kpi-val { font-size: 20px; font-weight: 800; color: #0f172a; }
  .kpi-lbl { font-size: 11px; color: #64748b; margin-top: 2px; }
  .section { margin-bottom: 22px; }
  .section-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; margin-bottom: 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
  th { background: #f8fafc; color: #475569; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
  .mono { font-family: 'SF Mono', Menlo, monospace; font-size: 11px; }
  .seal { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 14px 16px; margin-bottom: 20px; }
  .footer { border-top: 1px solid #e2e8f0; padding-top: 14px; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
  @media print { body { padding: 20px; } }
</style></head><body>
<div class="header">
  <div>
    <div class="logo">CPSL — Insurer Risk &amp; Claims Evidence Report</div>
    <div class="sub">Incident Reconstruction Engine (IRE) · ${escapeHtml(site.name)} (${escapeHtml(site.city || 'UK')})</div>
  </div>
  <div class="badge">${escapeHtml(site.type.toUpperCase())} SITE</div>
</div>

<div class="summary-grid">
  <div class="kpi"><div class="kpi-val">${siteData.cameras.length}</div><div class="kpi-lbl">Monitored Cameras</div></div>
  <div class="kpi"><div class="kpi-val">${activeDomains.length}/4</div><div class="kpi-lbl">Active Telemetry Domains</div></div>
  <div class="kpi"><div class="kpi-val">${clockReadyCount}/${siteData.clockProfiles.length}</div><div class="kpi-lbl">Cross-Modal Reconciled Sources</div></div>
  <div class="kpi"><div class="kpi-val">${siteData.baselineProgress < 100 ? 'Learning' : `${siteData.baselineDays}d Ready`}</div><div class="kpi-lbl">Site Baseline Status</div></div>
</div>

<div class="section">
  <div class="section-title">Site Risk &amp; Source Coverage Summary</div>
  <table>
    <thead><tr><th>Metric</th><th>Verified Value</th><th>Assurance Notes</th></tr></thead>
    <tbody>
      <tr><td>Protected Site</td><td>${escapeHtml(site.name)} — ${escapeHtml(site.city || 'UK')}</td><td>Single-site isolated telemetry store &amp; edge processing</td></tr>
      <tr><td>Total Reconstructed Incidents</td><td>${siteIncidents.length} (${criticalCount} Critical · ${highCount} High)</td><td>Unrated incidents pending review: ${openCount}</td></tr>
      <tr><td>Ingested Telemetry Events</td><td>${siteData.totalEvents} total</td><td>CCTV ${siteData.counts.cctv} · Access ${siteData.counts.access} · Machine ${siteData.counts.machine} · Network ${siteData.counts.network}</td></tr>
      <tr><td>Evidence Integrity Posture</td><td>Observed [O] &amp; Inferred [I] tagged</td><td>SHA-256 chain hashes &amp; tamper-evident gap ledger</td></tr>
    </tbody>
  </table>
</div>

<div class="section">
  <div class="section-title">Recorded Suspicion Chains &amp; Evidence Seals (${siteIncidents.length})</div>
  <table>
    <thead><tr><th>ID</th><th>Severity</th><th>Scenario</th><th>Timestamp</th><th>Confidence</th><th>Feedback</th></tr></thead>
    <tbody>
      ${siteIncidents.length === 0
        ? '<tr><td colspan="6">No incidents recorded on this site during the current monitoring window.</td></tr>'
        : siteIncidents.map(inc => `<tr>
            <td class="mono">${escapeHtml(inc.id)}</td>
            <td>${escapeHtml(inc.severity.toUpperCase())}</td>
            <td>${escapeHtml(inc.title)}</td>
            <td class="mono">${escapeHtml(inc.time)}</td>
            <td>${inc.confidence}%</td>
            <td>${escapeHtml((inc.rating || 'Pending review').toUpperCase())}</td>
          </tr>`).join('')}
    </tbody>
  </table>
</div>

<div class="seal">
  <div style="font-size:12px;font-weight:700;color:#065f46;margin-bottom:4px;">✓ Tamper-Evident UK GDPR &amp; Insurance Chain-of-Custody Statement</div>
  <div style="font-size:11px;color:#047857;">Edge video remains on-site under UK GDPR. Only time-aligned metadata hashes, clock-offset proofs, and Observed [O]/Inferred [I] suspicion chains are included for underwriting and claims verification.</div>
</div>

<div class="footer">
  <div>CPSL — Cyber-Physical Security Layer Ltd &nbsp;·&nbsp; Insurer Risk Pack</div>
  <div>Generated: ${escapeHtml(new Date().toLocaleString())}</div>
</div>
</body></html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (win) setTimeout(() => win.print(), 800);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
