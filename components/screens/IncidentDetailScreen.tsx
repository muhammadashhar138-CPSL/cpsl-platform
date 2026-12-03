'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import AppLayout from '../AppLayout';
import AlertManagerModal from '../AlertManagerModal';
import PackLimitModal from '../PackLimitModal';
import { useEvidencePackExport } from '@/lib/useEvidencePackExport';

const domColors: Record<string, string> = { cctv: '#1a7fe8', access: '#22c55e', machine: '#f59e0b', network: '#ef4444' };

export default function IncidentDetailScreen() {
  const { state, dispatch } = useStore();
  const s = state.detailIncident;
  const [alertOpen, setAlertOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const { packLimitReached, packLimitModalOpen, setPackLimitModalOpen, exportPack } = useEvidencePackExport();

  if (!s) {
    return (
      <AppLayout active="incidentQueue">
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 32 }}>📄</div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>No incident selected</div>
          <button
            onClick={() => dispatch({ type: 'SET_SCREEN', screen: 'incidentQueue' })}
            style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
          >
            ← Back to Queue
          </button>
        </div>
        <PackLimitModal open={packLimitModalOpen} onClose={() => setPackLimitModalOpen(false)} />
    </AppLayout>
    );
  }

  const sevColor = s.severity === 'critical' ? 'var(--danger)' : s.severity === 'high' ? 'var(--warn)' : 'var(--accent)';
  const sevBg = s.severity === 'critical' ? 'rgba(239,68,68,0.12)' : s.severity === 'high' ? 'rgba(245,158,11,0.12)' : 'rgba(26,127,232,0.12)';
  const targetSiteId = s.siteId || state.activeSite?.id || '';

  return (
    <AppLayout active="incidentQueue">
      {alertOpen && <AlertManagerModal incident={s} onClose={() => setAlertOpen(false)} />}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, fontSize: 12, color: 'var(--muted)' }}>
          <button
            onClick={() => dispatch({ type: 'SET_SCREEN', screen: 'incidentQueue' })}
            style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: 12, padding: 0 }}
          >
            ← Incident Queue
          </button>
          <span>/</span>
          <span>{s.id}</span>
        </div>

        {/* Header */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 5, background: sevBg, color: sevColor }}>{s.severity.toUpperCase()}</span>
                <span style={{ fontSize: 10, background: 'rgba(139,92,246,0.12)', color: 'var(--chain)', padding: '3px 10px', borderRadius: 5, fontWeight: 600 }}>IRE RECONSTRUCTED</span>
                {s.merkleRoot && <span style={{ fontSize: 10, background: 'rgba(34,197,94,0.12)', color: 'var(--ok)', padding: '3px 10px', borderRadius: 5, fontWeight: 600 }}>🔒 {s.merkleRoot}</span>}
                <span style={{ fontSize: 10, color: 'var(--muted)' }}>{s.id}</span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>{s.title}</div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                Site: {s.siteName} &nbsp;·&nbsp; {s.time} &nbsp;·&nbsp; Chain Confidence: <strong style={{ color: sevColor }}>{s.confidence}%</strong> &nbsp;·&nbsp; {s.classification}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <button
                onClick={() => exportPack(s)}
                style={{ background: packLimitReached ? 'var(--surface2)' : 'var(--accent)', color: packLimitReached ? 'var(--muted)' : '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {packLimitReached ? '🔒 Pack Limit Reached' : '📥 Export Evidence Pack'}
              </button>
              <button
                onClick={() => setAlertOpen(true)}
                style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--warn)', borderRadius: 8, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
              >
                📧 Alert Manager
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Constrained Narrative */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8 }}>Constrained Narrative (Stage D)</div>
                  <span style={{ fontSize: 10, color: 'var(--chain)', background: 'rgba(139,92,246,0.1)', padding: '2px 8px', borderRadius: 8, fontWeight: 600 }}>Observed [O] vs Inferred [I]</span>
                </div>
                {targetSiteId && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, color: 'var(--muted)' }}>Rate:</span>
                    {(['useful', 'noise', 'unsure'] as const).map(r => (
                      <button
                        key={r}
                        onClick={() => dispatch({ type: 'RATE_INCIDENT', siteId: targetSiteId, incidentId: s.id, rating: r })}
                        style={{
                          padding: '3px 9px',
                          fontSize: 10,
                          fontWeight: 700,
                          borderRadius: 6,
                          cursor: 'pointer',
                          border: `1px solid ${s.rating === r ? 'var(--accent)' : 'var(--border)'}`,
                          background: s.rating === r ? 'rgba(26,127,232,0.18)' : 'var(--surface2)',
                          color: s.rating === r ? 'var(--accent)' : 'var(--muted2)',
                          textTransform: 'capitalize',
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div
                style={{ fontSize: 13, lineHeight: 1.85, color: 'var(--text)' }}
                dangerouslySetInnerHTML={{
                  __html: s.narrative.replace(
                    /<div class="hbox">/g,
                    '<div style="background:rgba(26,127,232,0.07);border-left:2px solid var(--accent);padding:8px 12px;border-radius:0 6px 6px 0;margin:12px 0;font-size:12px;">'
                  ),
                }}
              />
            </div>

            {/* Suspicion Chain */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8 }}>Clock-Reconciled Suspicion Chain (Stage B &amp; C)</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', overflowX: 'auto', paddingBottom: 8, gap: 4 }}>
                {s.chain.map((e, i) => (
                  <div key={`${e.domain}-${i}`} style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                    {i > 0 && <div style={{ color: 'var(--chain)', fontSize: 20, padding: '0 6px', marginTop: 10 }}>→</div>}
                    <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderTop: `3px solid ${domColors[e.domain]}`, borderRadius: 10, padding: '12px 14px', minWidth: 165 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: domColors[e.domain] }}>{e.domain}</span>
                        <span style={{ fontSize: 8, fontWeight: 800, padding: '1px 5px', borderRadius: 3, background: e.evidenceTag === 'I' ? 'rgba(139,92,246,0.2)' : 'rgba(34,197,94,0.18)', color: e.evidenceTag === 'I' ? '#c4b5fd' : '#4ade80' }}>
                          {e.evidenceTag === 'I' ? 'INFERRED [I]' : 'OBSERVED [O]'}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.4, marginBottom: 6 }}>{e.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.4, whiteSpace: 'pre-line' }}>{e.detail}</div>
                      <div style={{ fontSize: 10, color: 'var(--muted2)', marginTop: 5 }}>{e.evidenceId || ''}</div>
                      <div style={{ fontSize: 11, color: 'var(--chain)', fontWeight: 700, marginTop: 4 }}>Conf: {e.conf}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Response Guidance */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8 }}>Recommended Response Actions</div>
                <span style={{ fontSize: 10, color: 'var(--muted2)', background: 'var(--surface2)', padding: '2px 8px', borderRadius: 8 }}>Saved to Evidence Pack</span>
              </div>
              {s.response.map((r, i) => {
                const doneAt = s.completedActions?.[i];
                return (
                  <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, padding: '10px 12px', background: doneAt ? 'rgba(34,197,94,0.06)' : 'var(--surface2)', border: `1px solid ${doneAt ? 'rgba(34,197,94,0.3)' : 'transparent'}`, borderRadius: 8, alignItems: 'center' }}>
                    <div style={{ width: 24, height: 24, borderRadius: '50%', background: doneAt ? 'var(--ok)' : 'var(--accent)', color: '#fff', fontSize: 11, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {doneAt ? '✓' : i + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, textDecoration: doneAt ? 'line-through' : 'none', color: doneAt ? 'var(--muted)' : 'var(--text)' }}>{r}</div>
                      {doneAt && <div style={{ fontSize: 10, color: 'var(--ok)', marginTop: 2 }}>Completed at {doneAt}</div>}
                    </div>
                    <button
                      onClick={() => dispatch({ type: 'TOGGLE_ACTION_DONE', incidentId: s.id, stepIndex: i })}
                      style={{ background: doneAt ? 'rgba(34,197,94,0.15)' : 'none', border: `1px solid ${doneAt ? 'var(--ok)' : 'var(--border)'}`, color: 'var(--ok)', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}
                    >
                      {doneAt ? '✓ Completed' : 'Mark Done'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 12 }}>IRE Metrics &amp; Integrity</div>
              {[
                ['Confidence', `${s.confidence}%`],
                ['Steps correlated', s.chain.length.toString()],
                ['Gap Ledger entries', `${s.gapsFilled} inferred`],
                ['Processing latency', `${s.latency}ms`],
                ['Classification', s.classification],
                ['Threat score', `${s.threatScore}/100`],
                ['Merkle root', s.merkleRoot || 'Edge sealed'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                  <span style={{ color: 'var(--muted)' }}>{k}</span>
                  <span style={{ fontWeight: 700, color: 'var(--accent)', textAlign: 'right' }}>{v}</span>
                </div>
              ))}
            </div>

            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 12 }}>Actions</div>
              <button
                onClick={() => exportPack(s)}
                style={{ width: '100%', background: packLimitReached ? 'var(--surface2)' : 'var(--accent)', color: packLimitReached ? 'var(--muted)' : '#fff', border: `1px solid ${packLimitReached ? 'var(--border)' : 'var(--accent)'}`, borderRadius: 8, padding: '9px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', marginBottom: 8, textAlign: 'left' }}
              >
                {packLimitReached ? '🔒 Pack Limit Reached' : '📥 Export Sealed Evidence Pack'}
              </button>
              <button
                onClick={() => setAlertOpen(true)}
                style={{ width: '100%', background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 14px', fontSize: 12, cursor: 'pointer', marginBottom: 8, textAlign: 'left' }}
              >
                📧 Alert Site Contact / Team
              </button>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(`${s.id}: ${s.title} (${s.siteName})`);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                style={{ width: '100%', background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 14px', fontSize: 12, cursor: 'pointer', textAlign: 'left' }}
              >
                {copiedLink ? '✓ Copied Incident Summary' : '🔗 Copy Incident Reference'}
              </button>
            </div>
          </div>
        </div>
      </div>
      <PackLimitModal open={packLimitModalOpen} onClose={() => setPackLimitModalOpen(false)} />
    </AppLayout>
  );
}
