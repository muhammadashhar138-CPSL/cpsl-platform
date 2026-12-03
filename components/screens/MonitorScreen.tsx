'use client';

import { useState, useCallback } from 'react';
import { useStore } from '@/lib/store';
import { useMonitoring } from '@/lib/useMonitoring';
import AppLayout from '../AppLayout';
import CameraGrid from '../CameraGrid';
import AlertManagerModal from '../AlertManagerModal';
import ConfirmModal from '../ConfirmModal';
import { Domain, Incident } from '@/lib/types';
import { createInitialSiteData } from '@/lib/siteEngine';
import { generateReport, generateInsurerReport } from '@/lib/report';
import { getPlanConfig } from '@/lib/plans';

const domColors: Record<Domain, string> = {
  cctv: '#1a7fe8',
  access: '#22c55e',
  machine: '#f59e0b',
  network: '#ef4444',
};

export default function DashboardScreen() {
  const { state, dispatch, triggerSiteScenario } = useStore();
  const { monitoring, startMonitoring: globalStartMonitoring, stopMonitoring: globalStopMonitoring } = useMonitoring();
  const site = state.activeSite;
  const plan = getPlanConfig(state.settings.subscriptionLevel);

  const [alertManagerOpen, setAlertManagerOpen] = useState(false);
  const [alertManagerIncident, setAlertManagerIncident] = useState<Incident | null>(null);
  const [packLimitModalOpen, setPackLimitModalOpen] = useState(false);

  const siteData = site ? state.siteDataById[site.id] || createInitialSiteData(site) : null;
  const isSiteMonitoring = Boolean(site && monitoring.isActive && monitoring.activeSiteId === site.id);
  const packLimitReached =
    plan.evidencePackLimit !== null && state.evidencePacksExported >= plan.evidencePackLimit;

  const handleExportPack = (inc: Incident) => {
    if (packLimitReached) {
      setPackLimitModalOpen(true);
      return;
    }
    dispatch({ type: 'RECORD_EVIDENCE_PACK' });
    generateReport(inc);
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const openAlertManager = useCallback(
    (inc?: Incident | null) => {
      setAlertManagerIncident(inc || siteData?.activeScenario || null);
      setAlertManagerOpen(true);
    },
    [siteData?.activeScenario]
  );

  const toggleMonitoring = () => {
    if (!site) return;
    if (isSiteMonitoring) {
      globalStopMonitoring();
    } else {
      globalStartMonitoring(site.id);
    }
  };

  const openModal = (inc: Incident) => dispatch({ type: 'SET_MODAL_INCIDENT', incident: inc });
  const openDetail = (inc: Incident) => {
    dispatch({ type: 'SET_DETAIL_INCIDENT', incident: inc });
    dispatch({ type: 'SET_SCREEN', screen: 'incidentDetail' });
  };

  if (!site || !siteData) {
    return (
      <AppLayout active="dashboard">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: 16, textAlign: 'center', padding: 24 }}>
          <div style={{ fontSize: 48 }}>🏭</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Select a site first to see monitoring</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', maxWidth: 420 }}>
            No site is currently selected. Choose or create a site to view isolated telemetry and incident reconstruction.
          </div>
          <button
            onClick={() => dispatch({ type: 'SET_SCREEN', screen: 'multiSite' })}
            style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 24px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
          >
            ⊞ Go to Multi-Site — Select a Site
          </button>
        </div>
      </AppLayout>
    );
  }

  const {
    feeds,
    counts,
    totalEvents,
    latency,
    cpuUsage,
    threatScore,
    confidence,
    chainLatency,
    chainEvents,
    alertActive,
    alertTitle,
    narText,
    narActive,
    narReady,
    incidentQueue,
    timeline,
    siteRisk,
    activeScenario,
    cameras,
    clockProfiles,
    activityBars,
    baselineProgress,
    baselineDays,
    siteReadiness,
    avgDailyEvents,
    uptime,
  } = siteData;

  const typeIcons: Record<string, string> = { warehouse: '🏭', workshop: '🔧', logistics: '🚚', supply: '📦' };
  const domainType = (d: Domain) => (d === 'network' ? 'CYBER' : 'PHYSICAL');
  const domainTypeColor = (d: Domain) => (d === 'network' ? '#8b5cf6' : '#06b6d4');
  const currentHour = new Date().getHours();
  const isLearning = baselineProgress < 100;

  return (
    <>
      {alertManagerOpen && (
        <AlertManagerModal incident={alertManagerIncident} onClose={() => setAlertManagerOpen(false)} />
      )}
      <AppLayout active="dashboard">
        <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
          {/* Top bar */}
          <div style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '0 24px', minHeight: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>
                {typeIcons[site.type] || '🏭'} {site.name}
              </div>
              {isSiteMonitoring ? (
                <div style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.4)', color: 'var(--ok)', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--ok)', animation: 'blink 1.5s infinite' }} /> LIVE · {formatTime(monitoring.elapsedSeconds)}
                </div>
              ) : (
                <div style={{ background: 'rgba(100,116,139,0.12)', border: '1px solid var(--border)', color: 'var(--muted)', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 }}>
                  ⏸ PAUSED
                </div>
              )}
              <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 12, fontWeight: 700, background: isLearning ? 'rgba(245,158,11,0.14)' : 'rgba(34,197,94,0.12)', color: isLearning ? 'var(--warn)' : 'var(--ok)' }}>
                {isLearning ? `Learning Mode (${baselineProgress}%)` : `Calibrated (${baselineDays}d)`}
              </span>
              <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 12, fontWeight: 700, background: 'rgba(26,127,232,0.12)', color: 'var(--accent)' }}>
                {plan.name} · {plan.priceLabel}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {[
                { label: 'Events', value: totalEvents.toString() },
                { label: 'Latency', value: latency ? `${latency}ms` : '—' },
                { label: 'Readiness', value: `${siteReadiness}%` },
                { label: 'Uptime', value: uptime },
              ].map(s => (
                <div key={s.label} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', padding: '4px 10px', borderRadius: 20, fontSize: 11 }}>
                  {s.label}: <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{s.value}</span>
                </div>
              ))}
              {isLearning && (
                <button
                  onClick={() => dispatch({ type: 'FAST_FORWARD_BASELINE', siteId: site.id })}
                  title="Simulate 7-day clock convergence & baseline completion for demo"
                  style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd', borderRadius: 8, padding: '6px 12px', fontWeight: 600, fontSize: 11, cursor: 'pointer' }}
                >
                  ⏩ Converge Baseline
                </button>
              )}
              <button
                onClick={() => triggerSiteScenario(site.id, 0)}
                title="Run a representative cross-domain incident tailored to this site's type and sources"
                style={{ background: 'rgba(26,127,232,0.15)', border: '1px solid rgba(26,127,232,0.4)', color: 'var(--accent)', borderRadius: 8, padding: '6px 12px', fontWeight: 600, fontSize: 11, cursor: 'pointer' }}
              >
                ⚡ Simulate Incident
              </button>
              <button
                onClick={toggleMonitoring}
                style={{ background: isSiteMonitoring ? 'var(--danger)' : 'var(--ok)', color: isSiteMonitoring ? '#fff' : '#000', border: 'none', borderRadius: 8, padding: '7px 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {isSiteMonitoring ? '⏸ Stop Monitoring' : '▶ Start Monitoring'}
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="cpsl-monitor-split">
            <main style={{ overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {!isSiteMonitoring && totalEvents === 0 && incidentQueue.length === 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 380, gap: 14, textAlign: 'center', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 32 }}>
                  <div style={{ fontSize: 44 }}>{typeIcons[site.type] || '🏭'}</div>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>
                    {site.name} — Ready for Monitoring
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--muted)', maxWidth: 480, lineHeight: 1.6 }}>
                    This site has its own isolated store ({cameras.length} {site.cctvSystem || 'ONVIF'} cameras, {clockProfiles.length} active source clocks, {baselineDays}d baseline). Click <strong>Start Monitoring</strong> to begin ingesting site-specific events or <strong>Simulate Incident</strong> to test reconstruction.
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button onClick={toggleMonitoring} style={{ background: 'var(--ok)', color: '#000', border: 'none', borderRadius: 8, padding: '10px 22px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                      ▶ Start Monitoring
                    </button>
                    <button onClick={() => triggerSiteScenario(site.id, 0)} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 8, padding: '10px 18px', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                      ⚡ Simulate Tailored Incident
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Stats row */}
                  <div className="cpsl-stats-grid">
                    {[
                      {
                        label: 'SITE RISK SCORE',
                        value: threatScore ?? '—',
                        sub: alertActive ? '↑ Active Investigation' : 'Nominal',
                        color: threatScore && threatScore > 75 ? 'var(--danger)' : threatScore && threatScore > 50 ? 'var(--warn)' : 'var(--ok)',
                      },
                      {
                        label: 'SITE INCIDENTS',
                        value: incidentQueue.length,
                        sub: `${incidentQueue.filter(i => i.severity === 'critical').length} critical · ${incidentQueue.filter(i => i.severity === 'high').length} high`,
                        color: incidentQueue.length > 0 ? 'var(--danger)' : 'var(--ok)',
                      },
                      {
                        label: 'CHAIN STEPS',
                        value: chainEvents.length,
                        sub: 'Observed [O] + Inferred [I]',
                        color: 'var(--chain)',
                      },
                      {
                        label: 'SITE READINESS',
                        value: `${siteReadiness}%`,
                        sub: `${clockProfiles.filter(c => c.reconciled).length}/${clockProfiles.length} clocks reconciled`,
                        color: siteReadiness >= 80 ? 'var(--ok)' : 'var(--warn)',
                      },
                      {
                        label: 'EVALUATION TARGET',
                        value: 'Pilot',
                        sub: 'Precision ≥0.85 · ECE ≤5%',
                        color: 'var(--accent)',
                      },
                    ].map(s => (
                      <div key={s.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 16px' }}>
                        <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--muted)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>{s.label}</div>
                        <div style={{ fontSize: 26, fontWeight: 900, color: s.color, lineHeight: 1, marginBottom: 4 }}>{s.value}</div>
                        <div style={{ fontSize: 10, color: 'var(--muted)' }}>{s.sub}</div>
                      </div>
                    ))}
                  </div>

                  {/* Alert banner */}
                  {alertActive && (
                    <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.45)', borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, animation: 'pulseRed 2s infinite' }}>
                      <div style={{ fontSize: 20 }}>🚨</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, color: 'var(--danger)', fontSize: 13 }}>ACTIVE SUSPICION CHAIN DETECTED</div>
                        <div style={{ color: 'var(--muted)', fontSize: 11, marginTop: 2 }}>{alertTitle}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {incidentQueue[0] && (
                          <>
                            <button onClick={() => openModal(incidentQueue[0])} style={alertBtn('var(--danger)', '#fff')}>Investigate →</button>
                            <button onClick={() => handleExportPack(incidentQueue[0])} style={alertBtn('transparent', 'var(--danger)', 'var(--danger)')}>📥 Evidence Pack</button>
                            <button onClick={() => openAlertManager(incidentQueue[0])} style={alertBtn('transparent', 'var(--warn)', 'var(--warn)')}>📧 Alert Manager</button>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Site-Specific CCTV Camera Grid */}
                  <CameraGrid site={site} cameras={cameras} alertActive={alertActive} monitoring={isSiteMonitoring} />

                  {/* Stage B & C: Clock Reconciliation + Evidence Graph Suspicion Chain */}
                  <Section title="⛓ Suspicion Chain & Clock Reconciliation" badge="IRE STAGE B & C">
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 14 }}>
                        <div style={{ textAlign: 'center', minWidth: 60 }}>
                          <div style={{ fontSize: 32, fontWeight: 900, lineHeight: 1, color: threatScore == null ? 'var(--muted)' : threatScore > 75 ? 'var(--danger)' : threatScore > 50 ? 'var(--warn)' : 'var(--ok)' }}>
                            {threatScore ?? '—'}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>Threat Score</div>
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)', marginBottom: 5 }}>
                            <span>Calibrated Chain Confidence (Observed [O] &amp; Gap Ledger [I])</span>
                            <span style={{ fontWeight: 700, color: confidence > 0 ? 'var(--accent)' : 'var(--muted)' }}>{confidence}%</span>
                          </div>
                          <div style={{ height: 6, background: 'var(--border)', borderRadius: 3 }}>
                            <div style={{ height: '100%', width: `${confidence}%`, background: 'linear-gradient(90deg, var(--accent), var(--danger))', borderRadius: 3, transition: 'width 0.8s ease' }} />
                          </div>
                        </div>
                        <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px', textAlign: 'center' }}>
                          <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--ok)' }}>{chainLatency || '—'}</div>
                          <div style={{ fontSize: 10, color: 'var(--muted)' }}>ms latency</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', paddingBottom: 4, gap: 2 }}>
                        {chainEvents.length === 0 ? (
                          <div style={{ color: 'var(--muted)', fontSize: 12, padding: '8px 4px' }}>
                            Monitoring enabled sources for {site.name} — suspicion chain appears when correlated anomalies are detected (or click ⚡ Simulate Incident).
                          </div>
                        ) : (
                          chainEvents.map((e, i) => (
                            <div key={`${e.domain}-${i}`} style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                              {i > 0 && <div style={{ color: 'var(--chain)', fontSize: 16, padding: '0 4px' }}>→</div>}
                              <div style={{ background: e.evidenceTag === 'I' ? 'rgba(139,92,246,0.12)' : 'rgba(26,127,232,0.08)', border: `1px ${e.evidenceTag === 'I' ? 'dashed' : 'solid'} rgba(139,92,246,0.35)`, borderTop: `2px solid ${domColors[e.domain]}`, borderRadius: 8, padding: '8px 12px', minWidth: 150, maxWidth: 200 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                                  <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--muted)' }}>{e.domain}</span>
                                  <span style={{ fontSize: 8, fontWeight: 800, padding: '1px 5px', borderRadius: 3, background: e.evidenceTag === 'I' ? 'rgba(139,92,246,0.25)' : 'rgba(34,197,94,0.2)', color: e.evidenceTag === 'I' ? '#c4b5fd' : '#4ade80' }}>
                                    {e.evidenceTag === 'I' ? 'INFERRED [I]' : 'OBSERVED [O]'}
                                  </span>
                                </div>
                                <div style={{ fontSize: 11, fontWeight: 600, lineHeight: 1.3, marginBottom: 4 }}>{e.label}</div>
                                <span style={{ fontSize: 8, fontWeight: 800, padding: '1px 5px', borderRadius: 3, background: domainType(e.domain) === 'CYBER' ? 'rgba(139,92,246,0.2)' : 'rgba(6,182,212,0.15)', color: domainTypeColor(e.domain), letterSpacing: 0.5 }}>
                                  {domainType(e.domain)}
                                </span>
                                {e.clockNote && <div style={{ fontSize: 9, color: 'var(--muted2)', marginTop: 3 }}>{e.clockNote}</div>}
                                <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>{e.time} · {e.evidenceId || ''}</div>
                                <div style={{ fontSize: 10, color: 'var(--chain)', fontWeight: 700, marginTop: 2 }}>Conf: {e.conf}%</div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </Section>

                  {/* 4 Live Feeds (showing disabled state honestly if source is turned off) */}
                  <Section title="◈ Live Data Source Feeds (Edge Metadata Only)">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      {(['cctv', 'access', 'machine', 'network'] as Domain[]).map(d => {
                        const enabled = site.sources[d];
                        const label = d === 'cctv' ? 'CCTV Metadata' : d === 'access' ? 'Access Control' : d === 'machine' ? 'Machine Telemetry' : 'Network Telemetry';
                        return (
                          <div key={d} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', opacity: enabled ? 1 : 0.6 }}>
                            <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <div style={{ fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: enabled ? domColors[d] : 'var(--muted)', animation: isSiteMonitoring && enabled ? 'blink 2s infinite' : 'none' }} />
                                {label}
                              </div>
                              <span style={{ fontSize: 10, color: 'var(--muted)', background: 'var(--surface2)', padding: '2px 6px', borderRadius: 4 }}>
                                {enabled ? counts[d] : 'Off'}
                              </span>
                            </div>
                            <div style={{ maxHeight: 170, overflowY: 'auto' }}>
                              {!enabled ? (
                                <div style={{ padding: '12px 14px', color: 'var(--muted)', fontSize: 11 }}>
                                  Not configured for {site.name}. Tracked as a coverage gap in the Gap Ledger.
                                </div>
                              ) : feeds[d].length === 0 ? (
                                <div style={{ padding: '12px 14px', color: 'var(--muted)', fontSize: 11 }}>
                                  {isSiteMonitoring ? 'Waiting for site events...' : 'Paused — click Start Monitoring to ingest metadata.'}
                                </div>
                              ) : (
                                feeds[d].map(item => (
                                  <div key={item.id} style={{ padding: '6px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start', gap: 8, background: item.isAnom ? 'rgba(239,68,68,0.05)' : 'transparent' }}>
                                    <span style={{ fontSize: 12, marginTop: 1, flexShrink: 0 }}>{item.icon}</span>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontSize: 11, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                                        <span style={{ flex: 1 }}>{item.event}</span>
                                        <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 3, background: item.isAnom ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.12)', color: item.isAnom ? 'var(--danger)' : 'var(--ok)', flexShrink: 0 }}>
                                          {item.isAnom ? 'ANOMALY' : 'NORMAL'}
                                        </span>
                                      </div>
                                      <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 1 }}>{item.time}</div>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Section>

                  {/* Stage D: Constrained Narrative Compiler + Manager Feedback */}
                  <Section title="📋 IRE — Constrained Narrative Compiler" badge="STAGE D">
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div style={{ fontSize: 11, color: 'var(--muted)', fontStyle: 'italic' }}>
                          Evidence-bound account: every statement cites Observed [O] or Inferred [I] evidence IDs
                        </div>
                        <div style={{ fontSize: 10, fontWeight: 700, padding: '2px 10px', borderRadius: 10, background: narActive ? 'rgba(239,68,68,0.15)' : 'rgba(139,92,246,0.12)', border: narActive ? '1px solid rgba(239,68,68,0.4)' : '1px solid rgba(139,92,246,0.3)', color: narActive ? 'var(--danger)' : 'var(--chain)' }}>
                          {narActive ? 'INCIDENT RECONSTRUCTED' : 'AWAITING DATA'}
                        </div>
                      </div>
                      {narText ? (
                        <div
                          style={{ fontSize: 13, lineHeight: 1.8, color: 'var(--text)' }}
                          dangerouslySetInnerHTML={{
                            __html: narText.replace(
                              /<div class="hbox">/g,
                              '<div style="background:rgba(26,127,232,0.07);border-left:2px solid var(--accent);padding:8px 12px;border-radius:0 6px 6px 0;margin:10px 0;font-size:12px;">'
                            ),
                          }}
                        />
                      ) : (
                        <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.7 }}>
                          The IRE monitors enabled data sources for <strong>{site.name}</strong>. When correlated events cross the suspicion threshold, a constrained narrative with evidence citations and Gap Ledger annotations is compiled automatically.
                        </div>
                      )}
                      {narReady && activeScenario && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <NarBtn primary onClick={() => openModal(activeScenario)}>🔍 Full Reconstruction</NarBtn>
                            <NarBtn onClick={() => handleExportPack(activeScenario)}>
                              📥 {packLimitReached ? `Pack Limit (${plan.evidencePackLimit}/yr)` : 'Export Evidence Pack'}
                            </NarBtn>
                            {plan.hasInsurerReport && (
                              <NarBtn onClick={() => generateInsurerReport(site, siteData, incidentQueue)}>🛡 Insurer Report</NarBtn>
                            )}
                            <NarBtn onClick={() => openDetail(activeScenario)}>📄 View Full Detail</NarBtn>
                            <NarBtn onClick={() => openAlertManager(activeScenario)}>📧 Alert Manager</NarBtn>
                          </div>
                          {/* Manager Feedback Rating */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 600 }}>Manager rating:</span>
                            {(['useful', 'noise', 'unsure'] as const).map(r => {
                              const selected = activeScenario.rating === r;
                              return (
                                <button
                                  key={r}
                                  onClick={() => dispatch({ type: 'RATE_INCIDENT', siteId: site.id, incidentId: activeScenario.id, rating: r })}
                                  style={{
                                    padding: '4px 9px',
                                    fontSize: 10,
                                    fontWeight: 700,
                                    borderRadius: 6,
                                    cursor: 'pointer',
                                    border: `1px solid ${selected ? 'var(--accent)' : 'var(--border)'}`,
                                    background: selected ? 'rgba(26,127,232,0.18)' : 'var(--surface2)',
                                    color: selected ? 'var(--accent)' : 'var(--muted2)',
                                    textTransform: 'capitalize',
                                  }}
                                >
                                  {r}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </Section>

                  {/* 24-hr Activity Chart */}
                  <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', letterSpacing: 0.8, textTransform: 'uppercase' }}>
                        24-HR Event Activity vs {site.name} Baseline ({site.operatingHours || '07:00–19:00'})
                      </div>
                      <span style={{ fontSize: 10, color: 'var(--muted)' }}>{isLearning ? 'Day 0 initial profile' : '14-day learned profile'}</span>
                    </div>
                    {alertActive && (
                      <div style={{ fontSize: 11, color: 'var(--danger)', marginBottom: 10 }}>
                        ● Anomaly threshold crossed — correlated across {chainEvents.length} step{chainEvents.length !== 1 ? 's' : ''}
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 60 }}>
                      {activityBars.map(bar => {
                        const maxH = 60;
                        const normalH = Math.max(4, (bar.normal / 100) * maxH);
                        const anomH = bar.anomaly ? Math.max(4, (bar.anomaly / 60) * maxH) : 0;
                        const isNow = bar.hour === currentHour;
                        return (
                          <div key={bar.hour} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                            {anomH > 0 && <div style={{ width: '100%', height: anomH, background: 'rgba(239,68,68,0.7)', borderRadius: '2px 2px 0 0', minHeight: 4 }} title={`Anomaly: ${bar.anomaly}`} />}
                            <div style={{ width: '100%', height: Math.max(3, normalH - (anomH || 0)), background: isNow ? 'rgba(26,127,232,0.85)' : 'rgba(26,127,232,0.3)', borderRadius: anomH ? '0' : '2px 2px 0 0', minHeight: 3 }} title={`Normal: ${bar.normal}`} />
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                      {[0, 6, 12, 18, 23].map(h => (
                        <span key={h} style={{ fontSize: 9, color: 'var(--muted)' }}>{String(h).padStart(2, '0')}:00</span>
                      ))}
                    </div>
                  </div>

                  {/* Site Incident Queue */}
                  <Section title={`⚠ ${site.name} Incident Queue`}>
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                      <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ fontSize: 12, fontWeight: 700 }}>Site Queue</div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span style={{ fontSize: 11, color: 'var(--muted)' }}>{incidentQueue.length} for this site</span>
                          <button
                            onClick={() => dispatch({ type: 'SET_SCREEN', screen: 'incidentQueue' })}
                            style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--accent)', borderRadius: 6, padding: '3px 10px', fontSize: 11, cursor: 'pointer' }}
                          >
                            {plan.hasMultiSite ? 'Open Incident Queue →' : 'View Queue →'}
                          </button>
                        </div>
                      </div>
                      {incidentQueue.length === 0 ? (
                        <div style={{ padding: 14, color: 'var(--muted)', fontSize: 12 }}>No incidents recorded for {site.name} yet</div>
                      ) : (
                        incidentQueue.map(inc => (
                          <div key={inc.id} style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                                <SevBadge sev={inc.severity} />
                                <span style={{ fontSize: 12, fontWeight: 600 }}>{inc.title}</span>
                              </div>
                              <div style={{ fontSize: 10, color: 'var(--muted)' }}>
                                {inc.id} · {inc.chain.length} steps · Conf: {inc.confidence}% {inc.rating ? `· Rated: ${inc.rating}` : ''}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button onClick={() => openModal(inc)} style={smallBtn}>Investigate</button>
                              <button onClick={() => handleExportPack(inc)} style={smallBtn} title="Export Evidence Pack">📥</button>
                              <button onClick={() => openAlertManager(inc)} style={{ ...smallBtn, color: 'var(--warn)' }}>📧</button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </Section>
                </>
              )}
            </main>

            {/* Right panel */}
            <aside style={{ background: 'var(--surface)', borderLeft: '1px solid var(--border)', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
              <RPanel title="Clock Reconciliation (Stage B)">
                {clockProfiles.map(cp => (
                  <div key={cp.id} style={{ padding: '5px 0', borderBottom: '1px solid var(--border)', fontSize: 11 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ fontWeight: 600 }}>{cp.name}</span>
                      <span style={{ fontSize: 9, fontWeight: 700, color: cp.reconciled ? 'var(--ok)' : 'var(--warn)' }}>
                        {cp.reconciled ? `✓ ${cp.uncertaintyLabel}` : 'Unreconciled'}
                      </span>
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--muted)' }}>
                      {cp.vendor} · Drift: {cp.offsetLabel} ({cp.anchorsCollected} anchors)
                    </div>
                  </div>
                ))}
              </RPanel>

              <RPanel title="Site Baseline & Plan">
                <RRow label="Active plan" value={`${plan.name} (${plan.priceLabel})`} color="accent" />
                <RRow label="Retention / Packs" value={`${plan.maxRetentionDays}d · ${plan.evidencePackLimit ? `${state.evidencePacksExported}/${plan.evidencePackLimit} yr` : 'Unlimited'}`} />
                <RRow label="Shift window" value={site.operatingHours || '07:00–19:00'} color="accent" />
                <RRow label="Avg daily events" value={avgDailyEvents > 0 ? avgDailyEvents.toLocaleString() : 'Learning'} />
                <RRow label="Site risk" value={siteRisk} color={siteRisk === 'Critical' ? 'danger' : siteRisk === 'High' ? 'warn' : siteRisk === 'Medium' ? 'accent' : 'ok'} />
                <RRow label="Edge hardware" value={site.edgeHardware || 'Jetson Orin Nano'} />
                <RRow label="CPU usage" value={cpuUsage ? `${cpuUsage}%` : '—'} />
                <RRow label="Video off site" value="Never" color="ok" />
              </RPanel>

              <RPanel title="4-Stage IRE Pipeline (TRL 4)">
                {[
                  { l: 'A', t: 'Ingest & Integrity Seal', c: '#f59e0b' },
                  { l: 'B', t: 'Clock Reconciliation', c: '#8b5cf6' },
                  { l: 'C', t: 'Evidence Graph + Gap Ledger', c: '#1a7fe8' },
                  { l: 'D', t: 'Constrained Narrative [O/I]', c: '#22c55e' },
                ].map(n => (
                  <div key={n.l} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0', fontSize: 11 }}>
                    <div style={{ width: 18, height: 18, borderRadius: '50%', background: n.c, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 9, color: '#fff', flexShrink: 0 }}>{n.l}</div>
                    <span style={{ color: 'var(--muted2)' }}>{n.t}</span>
                    <div style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: isSiteMonitoring ? 'var(--ok)' : 'var(--muted)', animation: isSiteMonitoring ? 'blink 2s infinite' : 'none' }} />
                  </div>
                ))}
              </RPanel>

              <RPanel title="Recent Site Activity">
                {timeline.length === 0 ? (
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>No activity yet for {site.name}</div>
                ) : (
                  timeline.map((e, i) => (
                    <div key={`${e.time}-${i}`} style={{ display: 'flex', gap: 8, padding: '4px 0' }}>
                      <div style={{ width: 16, height: 16, borderRadius: '50%', background: e.color, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, marginTop: 1 }}>{e.icon}</div>
                      <div>
                        <div style={{ fontSize: 10, color: 'var(--text)', lineHeight: 1.3 }}>{e.ev}</div>
                        <div style={{ fontSize: 9, color: 'var(--muted)' }}>{e.time}</div>
                      </div>
                    </div>
                  ))
                )}
              </RPanel>
            </aside>
          </div>
        </div>
      </AppLayout>
      <ConfirmModal
        open={packLimitModalOpen}
        title="Annual Evidence Pack Limit Reached"
        message={`Your ${plan.name} plan (${plan.priceLabel}) includes ${plan.evidencePackLimit} sealed evidence packs per year (${state.evidencePacksExported}/${plan.evidencePackLimit} used).`}
        detail="Upgrade to Pro (£449/mo) or Multi-site (£1,200/4 sites) in Settings for unlimited Evidence Packs and Insurer Risk & Claims Reports."
        confirmLabel="Upgrade Plan →"
        cancelLabel="Close"
        variant="primary"
        onConfirm={() => dispatch({ type: 'SET_SCREEN', screen: 'settings' })}
        onClose={() => setPackLimitModalOpen(false)}
      />
    </>
  );
}

const smallBtn: React.CSSProperties = {
  background: 'var(--surface2)',
  border: '1px solid var(--border)',
  color: 'var(--text)',
  borderRadius: 6,
  padding: '4px 10px',
  fontSize: 11,
  cursor: 'pointer',
};

function alertBtn(bg: string, color: string, border?: string): React.CSSProperties {
  return { background: bg, color, border: `1px solid ${border || bg}`, borderRadius: 6, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer' };
}

function Section({ title, badge, children }: { title: string; badge?: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        {title}
        {badge && <span style={{ background: 'var(--chain)', color: '#fff', fontSize: 9, padding: '1px 6px', borderRadius: 10, fontWeight: 700, letterSpacing: 0.5 }}>{badge}</span>}
      </div>
      {children}
    </div>
  );
}

function RPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 8 }}>{title}</div>
      {children}
    </div>
  );
}

function RRow({ label, value, color }: { label: string; value: string; color?: string }) {
  const clr: Record<string, string> = { ok: 'var(--ok)', warn: 'var(--warn)', danger: 'var(--danger)', accent: 'var(--accent)' };
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '3px 0', fontSize: 11 }}>
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <span style={{ fontWeight: 700, color: (color && clr[color]) || 'var(--text)', textAlign: 'right' }}>{value}</span>
    </div>
  );
}

function NarBtn({ children, onClick, primary }: { children: React.ReactNode; onClick?: () => void; primary?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: primary ? 'rgba(26,127,232,0.12)' : 'var(--surface2)',
        border: `1px solid ${primary ? 'var(--accent)' : 'var(--border)'}`,
        color: primary ? 'var(--accent)' : 'var(--text)',
        padding: '6px 12px',
        borderRadius: 6,
        fontSize: 11,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        fontWeight: primary ? 600 : 400,
      }}
    >
      {children}
    </button>
  );
}

function SevBadge({ sev }: { sev: string }) {
  const cfg: Record<string, { bg: string; color: string }> = {
    critical: { bg: 'rgba(239,68,68,0.15)', color: 'var(--danger)' },
    high: { bg: 'rgba(245,158,11,0.15)', color: 'var(--warn)' },
    medium: { bg: 'rgba(26,127,232,0.15)', color: 'var(--accent)' },
  };
  const c = cfg[sev] || cfg.medium;
  return <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 3, background: c.bg, color: c.color }}>{sev.toUpperCase()}</span>;
}
