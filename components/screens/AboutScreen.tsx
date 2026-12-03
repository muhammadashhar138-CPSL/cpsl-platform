'use client';

import AppLayout from '../AppLayout';

export default function AboutScreen() {
  return (
    <AppLayout active="about">
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto', maxWidth: 860 }}>
        <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>About CPSL</div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 28 }}>Cyber-Physical Security Layer — Platform Overview</div>

        <div style={{ background: 'linear-gradient(135deg, rgba(26,127,232,0.1) 0%, rgba(139,92,246,0.05) 100%)', border: '1px solid rgba(26,127,232,0.2)', borderRadius: 14, padding: 28, marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div style={{ width: 56, height: 56, background: 'var(--accent)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 900, color: '#fff' }}>
              C
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 900 }}>Cyber-Physical Security Layer Ltd</div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>Evidence-Grade Incident Reconstruction for UK SMEs · TRL 4 Prototype</div>
            </div>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.8, color: 'var(--muted2)' }}>
            CPSL connects to existing brownfield cameras, door controllers, machines, and network switches via an on-site edge node. It seals events at capture (SHA-256 + hourly Merkle root), reconciles unsynchronised device clocks using cross-modal anchor events, maintains an Evidence Graph with a separated Gap Ledger, and compiles a constrained narrative in which every sentence cites Observed [O] or Inferred [I] evidence IDs.
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
          {[
            {
              name: 'Muhammad Ashhar',
              role: 'Co-Founder & CEO · AI & Forensic Logic',
              init: 'MA',
              detail: 'Leads product direction, IRE scoring & reconstruction logic, and commercial discovery. MSc Cyber Security & Forensics, University of Westminster.',
            },
            {
              name: 'Muhammad Asil Shahzad',
              role: 'Co-Founder & CTO · Edge & Security Architecture',
              init: 'AS',
              detail: 'Leads 4-stage IRE architecture, edge gateway engineering, IoT security, and pilot evaluation protocol. MSc Cyber Security & Forensics, University of Westminster.',
            },
          ].map(f => (
            <div key={f.name} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 16, color: '#fff' }}>{f.init}</div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>{f.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{f.role}</div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted2)', lineHeight: 1.7 }}>{f.detail}</div>
            </div>
          ))}
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Verified Readiness &amp; Evaluation Targets</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {[
              { label: 'Current Readiness', value: 'TRL 4 — Prototype & Test Rig', color: 'var(--accent)' },
              { label: 'Clock Target', value: '≤ 1s residual error (±5m drift)', color: 'var(--ok)' },
              { label: 'Event Linking Target', value: 'Precision ≥ 0.85 / Recall ≥ 0.75', color: 'var(--ok)' },
              { label: 'Calibration Target', value: 'ECE ≤ 5% (Gap Ledger)', color: 'var(--ok)' },
              { label: 'Data Sovereignty', value: 'Edge-only video & raw logs', color: 'var(--ok)' },
              { label: 'Next Milestone', value: 'Independent Evaluation (M6)', color: 'var(--accent)' },
            ].map(s => (
              <div key={s.label} style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: s.color }}>{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
