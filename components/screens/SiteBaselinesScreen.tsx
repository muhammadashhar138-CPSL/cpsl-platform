'use client';

import { useStore } from '@/lib/store';
import AppLayout from '../AppLayout';
import { createInitialSiteData } from '@/lib/siteEngine';
import { getPlanConfig } from '@/lib/plans';

export default function SiteBaselinesScreen() {
  const { state, dispatch } = useStore();
  const site = state.activeSite;
  const plan = getPlanConfig(state.settings.subscriptionLevel);
  const siteData = site ? state.siteDataById[site.id] || createInitialSiteData(site) : null;

  if (!site || !siteData) {
    return (
      <AppLayout active="siteBaselines">
        <div style={{ flex: 1, padding: '28px 32px' }}>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No site selected</div>
          <button
            onClick={() => dispatch({ type: 'SET_SCREEN', screen: 'multiSite' })}
            style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
          >
            ⊞ Select a Site
          </button>
        </div>
      </AppLayout>
    );
  }

  const isLearning = siteData.baselineProgress < 100;
  const enabledCount = Object.values(site.sources).filter(Boolean).length;
  const reconciledCount = siteData.clockProfiles.filter(c => c.reconciled).length;

  const baselines = [
    {
      label: 'Configured Shift / Access Window',
      value: site.operatingHours || '07:00 – 19:00',
      status: 'Configured',
      detail: `Shift boundaries for ${site.name}`,
    },
    {
      label: 'Clock Reconciliation (Stage B)',
      value: `${reconciledCount} / ${siteData.clockProfiles.length} devices`,
      status: reconciledCount === siteData.clockProfiles.length ? 'Reconciled' : 'Learning',
      detail: 'Cross-modal anchor events estimate offset α & drift β per device',
    },
    {
      label: 'Avg Daily Events',
      value: siteData.avgDailyEvents > 0 ? `${siteData.avgDailyEvents.toLocaleString()} / day` : 'Collecting...',
      status: isLearning ? 'Learning' : 'Learned',
      detail: isLearning ? `${siteData.totalEvents} events captured since creation` : `Learned across ${siteData.baselineDays} days`,
    },
    {
      label: 'Camera Metadata Zones',
      value: site.sources.cctv ? `${siteData.cameras.length} zones (${site.cctvSystem || 'ONVIF'})` : 'Disabled',
      status: site.sources.cctv ? 'Active' : 'Gap Logged',
      detail: site.sources.cctv ? 'Motion & zone metadata only — raw video stays on site' : 'CCTV disabled — missing coverage tracked in Gap Ledger',
    },
    {
      label: 'Access Control Baseline',
      value: site.sources.access ? `${site.accessSystem || 'Access Panel'}` : 'Disabled',
      status: site.sources.access ? (isLearning ? 'Learning' : 'Learned') : 'Gap Logged',
      detail: 'Tokenised badge & door events — no HR names collected',
    },
    {
      label: 'Edge Gateway Hardware & Retention',
      value: `${site.edgeHardware || 'NVIDIA Jetson Orin Nano'} (${plan.maxRetentionDays}d)`,
      status: 'On-Site',
      detail: `${plan.hasStatisticalBaselines ? 'Statistical Baselines + Full Suspicion Chain' : 'Core 7-Day Operational Baseline'} · ${plan.maxRetentionDays}-day retention`,
    },
  ];

  const learnMetrics = [
    { label: 'Baseline learning progress', value: siteData.baselineProgress, color: isLearning ? 'var(--warn)' : 'var(--ok)' },
    { label: 'Site Readiness (clock alignment)', value: siteData.siteReadiness, color: 'var(--accent)' },
    { label: 'Data source coverage (4 domains)', value: (enabledCount / 4) * 100, color: 'var(--accent)' },
  ];

  return (
    <AppLayout active="siteBaselines">
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, gap: 16 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Site Baselines &amp; Clock Readiness</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              {site.name} · {plan.name} Plan ({isLearning ? 'Day-0 Learning Mode' : `${siteData.baselineDays}-day baseline complete`} · {plan.hasStatisticalBaselines ? 'Statistical Baselines' : 'Standard 7-Day Baseline'} · {plan.maxRetentionDays}d retention)
            </div>
          </div>
          {isLearning && (
            <button
              onClick={() => dispatch({ type: 'FAST_FORWARD_BASELINE', siteId: site.id })}
              style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd', borderRadius: 8, padding: '9px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >
              ⏩ Converge 7-Day Baseline (Demo)
            </button>
          )}
        </div>

        <div className="cpsl-split-panel">
          <div>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
              <div style={{ padding: '10px 18px', borderBottom: '1px solid var(--border)', background: 'var(--surface2)', fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                Site-Specific Baseline Parameters
              </div>
              {baselines.map((b, i) => (
                <div key={b.label} style={{ padding: '12px 18px', borderBottom: i < baselines.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{b.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{b.detail}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 3 }}>{b.value}</div>
                    <span
                      style={{
                        fontSize: 10,
                        padding: '2px 7px',
                        borderRadius: 10,
                        fontWeight: 600,
                        background:
                          b.status === 'Active' || b.status === 'Reconciled' || b.status === 'On-Site' || b.status === 'Learned'
                            ? 'rgba(34,197,94,0.12)'
                            : b.status === 'Gap Logged'
                            ? 'rgba(239,68,68,0.12)'
                            : 'rgba(245,158,11,0.12)',
                        color:
                          b.status === 'Active' || b.status === 'Reconciled' || b.status === 'On-Site' || b.status === 'Learned'
                            ? 'var(--ok)'
                            : b.status === 'Gap Logged'
                            ? 'var(--danger)'
                            : 'var(--warn)',
                      }}
                    >
                      {b.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Per-device clock profiles */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
              <div style={{ padding: '10px 18px', borderBottom: '1px solid var(--border)', background: 'var(--surface2)', fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                Cross-Modal Clock Reconciliation Model (Stage B)
              </div>
              {siteData.clockProfiles.map((cp, i) => (
                <div key={cp.id} style={{ padding: '12px 18px', borderBottom: i < siteData.clockProfiles.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{cp.name} ({cp.vendor})</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                      Estimated offset: {cp.offsetLabel} · Anchors observed: {cp.anchorsCollected}
                    </div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: cp.reconciled ? 'var(--ok)' : 'var(--warn)' }}>
                    {cp.reconciled ? `✓ Reconciled (${cp.uncertaintyLabel})` : '◌ Collecting Anchors'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, marginBottom: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Learning Progress</div>
              {learnMetrics.map(m => (
                <div key={m.label} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 11 }}>
                    <span style={{ color: 'var(--muted)' }}>{m.label}</span>
                    <span style={{ fontWeight: 700, color: m.color }}>{Math.round(m.value)}%</span>
                  </div>
                  <div style={{ height: 5, background: 'var(--border)', borderRadius: 3 }}>
                    <div style={{ height: '100%', width: `${m.value}%`, background: m.color, borderRadius: 3, transition: 'width 0.6s' }} />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ background: isLearning ? 'rgba(245,158,11,0.08)' : 'rgba(34,197,94,0.07)', border: `1px solid ${isLearning ? 'rgba(245,158,11,0.3)' : 'rgba(34,197,94,0.25)'}`, borderRadius: 10, padding: 16, marginBottom: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: isLearning ? 'var(--warn)' : 'var(--ok)', marginBottom: 6 }}>
                {isLearning ? '◌ Learning Mode Active' : '✓ Baseline & Clock Calibration Complete'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>
                {isLearning
                  ? 'This site was recently added and is collecting cross-modal anchor events to align device clocks and establish shift patterns.'
                  : `This site has ${siteData.baselineDays} days of baseline history and reconciled device clocks ready for suspicion-chain scoring.`}
              </div>
            </div>

            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 10 }}>Why Clock Reconciliation Matters</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.7 }}>
                Unlike enterprise platforms that assume NTP-synced hardware, brownfield SME sites run unsynchronised DVRs, access panels, and controllers. CPSL models true time = (1 + α) × device time + β from cross-modal anchors and flags unreconciled devices rather than trusting drifted timestamps.
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
