'use client';

import { useStore } from '@/lib/store';
import { Screen } from '@/lib/types';
import AppLayout from '../AppLayout';

export default function HelpScreen() {
  const { dispatch } = useStore();
  const nav = (s: Screen) => dispatch({ type: 'SET_SCREEN', screen: s });

  return (
    <AppLayout active="help">
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto', maxWidth: 900 }}>
        <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Help &amp; Getting Started</div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 28 }}>How the isolated site workspace and 4-stage IRE prototype work</div>

        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Quick Start Guide</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32 }}>
          {[
            {
              n: 1,
              title: 'Add a Site (Isolated Data Store)',
              desc: 'Go to Multi-Site and click "+ Add New Site". Enter the site name, type, operating window, and connected hardware. The new site starts clean at Day 0 (0 events, 0 incidents) and never shares state with other sites.',
              cta: 'Add Site',
              screen: 'addSite' as const,
            },
            {
              n: 2,
              title: 'Start Monitoring or Simulate Tailored Incident',
              desc: 'On the Dashboard, click "▶ Start Monitoring" to ingest simulated site-specific events for the enabled domains, or click "⚡ Simulate Incident" to trigger a cross-domain Suspicion Chain built for that site.',
              cta: null,
              screen: null,
            },
            {
              n: 3,
              title: 'Inspect Clock Reconciliation & Gap Ledger',
              desc: 'Use the Dashboard right panel or Site Baselines to inspect each device clock offset and anchor convergence. Click "⏩ Converge Baseline" on a new site to preview Day-7 reconciled readiness.',
              cta: null,
              screen: null,
            },
            {
              n: 4,
              title: 'Rate & Export Sealed Evidence Packs',
              desc: 'Every reconstructed narrative cites Observed [O] or Inferred [I] evidence IDs. Rate incidents Useful/Noise/Unsure and export a printable Evidence Pack with SHA-256 digest and Merkle root.',
              cta: 'View Reports',
              screen: 'reports' as const,
            },
          ].map(s => (
            <div key={s.n} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '16px 18px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--accent)', color: '#fff', fontWeight: 900, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {s.n}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{s.title}</div>
                <div style={{ fontSize: 12, color: 'var(--muted2)', lineHeight: 1.65 }}>{s.desc}</div>
              </div>
              {s.cta && s.screen && (
                <button onClick={() => nav(s.screen!)} style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 7, padding: '6px 14px', fontSize: 11, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}>
                  {s.cta} →
                </button>
              )}
            </div>
          ))}
        </div>

        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Four-Stage IRE Architecture (TRL 4)</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 32 }}>
          {[
            { l: 'A', color: '#f59e0b', title: 'Ingest & Integrity Seal', desc: 'Reads existing RTSP/ONVIF, access logs, PLC/diagnostic events, and port-mirrored flows; SHA-256 hashes at capture into hourly Merkle trees.' },
            { l: 'B', color: '#8b5cf6', title: 'Cross-Modal Clock Reconciliation', desc: 'Estimates device offset and drift from anchor events seen by two modalities, flagging unreconciled devices rather than trusting bad clocks.' },
            { l: 'C', color: '#1a7fe8', title: 'Evidence Graph & Gap Ledger', desc: 'Keeps observed facts separate from inferred links, assigning calibrated probabilities when a camera is offline or a log rotated.' },
            { l: 'D', color: '#22c55e', title: 'Constrained Narrative & Actions', desc: 'Compiles a fixed-grammar account where every sentence cites its evidence IDs [O] or [I, p], paired with cross-domain response steps.' },
          ].map(n => (
            <div key={n.l} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderLeft: `3px solid ${n.color}`, borderRadius: 10, padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: n.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 11, color: '#000', flexShrink: 0 }}>{n.l}</div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{n.title}</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>{n.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
