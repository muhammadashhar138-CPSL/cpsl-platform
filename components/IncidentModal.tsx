'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import AlertManagerModal from './AlertManagerModal';
import PackLimitModal from './PackLimitModal';
import { useEvidencePackExport } from '@/lib/useEvidencePackExport';

const domColors: Record<string, string> = { cctv: '#1a7fe8', access: '#22c55e', machine: '#f59e0b', network: '#ef4444' };

export default function IncidentModal() {
  const { state, dispatch } = useStore();
  const s = state.modalIncident;
  const [alertOpen, setAlertOpen] = useState(false);
  const { packLimitReached, packLimitModalOpen, setPackLimitModalOpen, exportPack } = useEvidencePackExport();
  if (!s) return null;

  const targetSiteId = s.siteId || state.activeSite?.id || '';
  const close = () => dispatch({ type: 'SET_MODAL_INCIDENT', incident: null });
  const openDetail = () => {
    dispatch({ type: 'SET_DETAIL_INCIDENT', incident: s });
    close();
    dispatch({ type: 'SET_SCREEN', screen: 'incidentDetail' });
  };

  return (
    <div
      id="modal-overlay"
      onClick={e => {
        if ((e.target as HTMLElement).id === 'modal-overlay') close();
      }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
    >
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, width: 840, maxWidth: '95vw', maxHeight: '88vh', overflowY: 'auto', padding: 26 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{s.title}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
              Chain ID: {s.id} · {s.severity.toUpperCase()} · Site: {s.siteName} {s.merkleRoot ? `· Seal: ${s.merkleRoot}` : ''}
            </div>
          </div>
          <button onClick={close} style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: 22, cursor: 'pointer', lineHeight: 1 }}>✕</button>
        </div>

        {/* Constrained Narrative */}
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--chain)', marginBottom: 6 }}>
          STAGE D — CONSTRAINED NARRATIVE (OBSERVED [O] VS INFERRED [I])
        </div>
        <div
          style={{ fontSize: 13, lineHeight: 1.75, background: 'var(--surface2)', borderRadius: 8, padding: '14px 16px', border: '1px solid var(--border)', marginBottom: 18 }}
          dangerouslySetInnerHTML={{
            __html: s.narrative.replace(
              /<div class="hbox">/g,
              '<div style="background:rgba(26,127,232,0.07);border-left:2px solid var(--accent);padding:8px 12px;border-radius:0 6px 6px 0;margin:10px 0;font-size:12px;">'
            ),
          }}
        />

        {/* Chain */}
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--chain)', marginBottom: 10 }}>
          STAGE B &amp; C — CLOCK-RECONCILED SUSPICION CHAIN
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, overflowX: 'auto', paddingBottom: 12, marginBottom: 18 }}>
          {s.chain.map((e, i) => (
            <div key={`${e.domain}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
              {i > 0 && <div style={{ color: 'var(--chain)', fontSize: 20 }}>→</div>}
              <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderTop: `3px solid ${domColors[e.domain]}`, borderRadius: 8, padding: '10px 12px', minWidth: 150, maxWidth: 200 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: domColors[e.domain] }}>{e.domain}</span>
                  <span style={{ fontSize: 8, fontWeight: 800, color: e.evidenceTag === 'I' ? '#c4b5fd' : '#4ade80' }}>
                    {e.evidenceTag === 'I' ? '[I]' : '[O]'}
                  </span>
                </div>
                <div style={{ fontSize: 11, fontWeight: 600, lineHeight: 1.3 }}>{e.label}</div>
                <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 3, whiteSpace: 'pre-line' }}>{e.detail}</div>
                <div style={{ fontSize: 10, color: 'var(--chain)', marginTop: 2, fontWeight: 700 }}>Conf: {e.conf}%</div>
              </div>
            </div>
          ))}
        </div>

        {/* Metrics + Response */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
          <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.8 }}>IRE &amp; Integrity Metrics</div>
            {[
              ['Confidence', `${s.confidence}%`],
              ['Steps correlated', s.chain.length.toString()],
              ['Gap Ledger entries', `${s.gapsFilled} inferred`],
              ['Processing latency', `${s.latency}ms`],
              ['Classification', s.classification],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                <span style={{ color: 'var(--muted)' }}>{k}</span>
                <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.8 }}>Recommended First Actions</div>
            {s.response.map((r, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, paddingBottom: 6, fontSize: 12 }}>
                <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--accent)', color: '#fff', fontSize: 9, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                <div>{r}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => exportPack(s)} style={{ flex: 1, background: packLimitReached ? 'var(--surface2)' : 'var(--accent)', color: packLimitReached ? 'var(--muted)' : '#fff', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
            {packLimitReached ? '🔒 Pack Limit' : '📥 Export Evidence Pack'}
          </button>
          <button onClick={() => setAlertOpen(true)} style={{ flex: 1, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', color: 'var(--warn)', borderRadius: 8, padding: '10px 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
            📧 Alert Manager
          </button>
          <button onClick={openDetail} style={{ flex: 1, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 8, padding: '10px 16px', fontSize: 12, cursor: 'pointer' }}>
            📄 Full Detail
          </button>
          {targetSiteId && (
            <div style={{ display: 'flex', gap: 4 }}>
              {(['useful', 'noise', 'unsure'] as const).map(r => (
                <button
                  key={r}
                  onClick={() => dispatch({ type: 'RATE_INCIDENT', siteId: targetSiteId, incidentId: s.id, rating: r })}
                  style={{
                    padding: '8px 10px',
                    fontSize: 11,
                    fontWeight: 600,
                    borderRadius: 8,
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
          <button onClick={close} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 8, padding: '10px 14px', fontSize: 12, cursor: 'pointer' }}>✕</button>
        </div>
      </div>
      {alertOpen && <AlertManagerModal incident={s} onClose={() => setAlertOpen(false)} />}
      <PackLimitModal open={packLimitModalOpen} onClose={() => setPackLimitModalOpen(false)} />
    </div>
  );
}
