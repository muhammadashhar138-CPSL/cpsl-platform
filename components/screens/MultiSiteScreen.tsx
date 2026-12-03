'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { getPlanConfig } from '@/lib/plans';
import AppLayout from '../AppLayout';
import ConfirmModal from '../ConfirmModal';
import { Site } from '@/lib/types';

const typeConfig = {
  warehouse: { icon: '🏭', label: 'Warehouse', color: '#1a7fe8', bg: 'rgba(26,127,232,0.12)' },
  workshop: { icon: '🔧', label: 'Vehicle Workshop', color: '#06b6d4', bg: 'rgba(6,182,212,0.12)' },
  logistics: { icon: '🚚', label: 'Logistics Hub', color: '#22c55e', bg: 'rgba(34,197,94,0.12)' },
  supply: { icon: '📦', label: 'Supply Chain / Mfg', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
};

export default function MultiSiteScreen() {
  const { state, dispatch } = useStore();
  const [viewTab, setViewTab] = useState<'sites' | 'benchmark' | 'partner'>('sites');
  const [siteToDelete, setSiteToDelete] = useState<Site | null>(null);
  const plan = getPlanConfig(state.settings.subscriptionLevel);

  const openSite = (site: Site) => {
    dispatch({ type: 'SET_ACTIVE_SITE', site });
    dispatch({ type: 'SET_SCREEN', screen: 'dashboard' });
  };

  const requestDeleteSite = (e: React.MouseEvent, site: Site) => {
    e.stopPropagation();
    setSiteToDelete(site);
  };

  const incCount = (site: Site) =>
    state.allIncidents.filter(i => i.siteId === site.id || (!i.siteId && i.siteName === site.name)).length;

  const totalInc = state.allIncidents.length;
  const activeSites = state.sites.filter(s => s.monitoring).length;

  if (!plan.hasMultiSite) {
    return (
      <AppLayout active="dashboard">
        <div style={{ flex: 1, padding: '48px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 14 }}>
          <div style={{ fontSize: 44 }}>⊞</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Multi-Site Console Requires the Multi-site Plan</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', maxWidth: 480, lineHeight: 1.6 }}>
            You are currently on <strong>{plan.name} ({plan.priceLabel})</strong>, which manages 1 site directly without multi-site menus. Upgrade to Multi-site (£1,200 / 4 sites) to unlock group benchmarking, partner estate console, and multi-site filtering.
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={() => dispatch({ type: 'UPDATE_SETTINGS', settings: { subscriptionLevel: 'multisite' } })}
              style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
            >
              Switch to Multi-site Plan →
            </button>
            <button
              onClick={() => dispatch({ type: 'SET_SCREEN', screen: 'dashboard' })}
              style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 8, padding: '10px 20px', fontSize: 13, cursor: 'pointer' }}
            >
              Back to Site Dashboard
            </button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout active="multiSite">
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22, gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Multi-Site Overview &amp; Estate Console</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              {plan.name} Plan ({plan.priceLabel}) · Each site retains isolated telemetry, cameras, clock reconciliation, and incident history
            </div>
          </div>
          <button
            onClick={() => dispatch({ type: 'SET_SCREEN', screen: 'addSite' })}
            style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
          >
            + Add New Site
          </button>
        </div>

        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 22 }}>
          {[
            { label: 'Total Sites', value: state.sites.length, icon: '🏭', color: 'var(--accent)' },
            { label: 'Monitoring Active', value: activeSites, icon: '🟢', color: 'var(--ok)' },
            { label: 'Estate Incidents', value: totalInc, icon: '⚠️', color: 'var(--danger)' },
            { label: 'Readiness Target', value: 'TRL 4', icon: '🎯', color: 'var(--chain)' },
          ].map(c => (
            <div key={c.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '16px 18px' }}>
              <div style={{ fontSize: 20, marginBottom: 8 }}>{c.icon}</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: c.color, marginBottom: 2 }}>{c.value}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.label}</div>
            </div>
          ))}
        </div>

        {/* View tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {([
            ['sites', 'Site Cards'],
            ['benchmark', 'Cross-Site Benchmark'],
            ['partner', 'Installer / Partner Console'],
          ] as const).map(([id, lb]) => (
            <button
              key={id}
              onClick={() => setViewTab(id)}
              style={{
                background: viewTab === id ? 'var(--accent)' : 'var(--surface)',
                border: `1px solid ${viewTab === id ? 'var(--accent)' : 'var(--border)'}`,
                color: viewTab === id ? '#fff' : 'var(--muted)',
                borderRadius: 8,
                padding: '7px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {lb}
            </button>
          ))}
        </div>

        {viewTab === 'sites' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {state.sites.map(site => {
              const tc = typeConfig[site.type] || typeConfig.warehouse;
              const inc = incCount(site);
              const sData = state.siteDataById[site.id];
              const isSelected = state.activeSite?.id === site.id;
              const isLearning = (sData?.baselineProgress ?? 0) < 100;
              return (
                <div
                  key={site.id}
                  onClick={() => openSite(site)}
                  style={{
                    background: 'var(--surface)',
                    border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                    borderRadius: 12,
                    padding: 20,
                    cursor: 'pointer',
                    position: 'relative',
                  }}
                >
                  <button
                    onClick={e => requestDeleteSite(e, site)}
                    aria-label={`Remove ${site.name}`}
                    style={{ position: 'absolute', top: 12, right: 12, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--muted)', borderRadius: 6, padding: '3px 8px', fontSize: 11, cursor: 'pointer' }}
                  >
                    ✕
                  </button>

                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 10, background: tc.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>{tc.icon}</div>
                    <div style={{ flex: 1, paddingRight: 32 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 2, lineHeight: 1.3 }}>{site.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>{tc.label} · {site.city}</div>
                    </div>
                  </div>

                  <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 14 }}>
                    {site.address && <div>{site.address}</div>}
                    {site.contact && <div>Contact: {site.contact}</div>}
                    <div style={{ marginTop: 4 }}>
                      Sources: {Object.entries(site.sources).filter(([, v]) => v).map(([k]) => k.toUpperCase()).join(', ') || 'none'}
                    </div>
                    <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 6, background: isLearning ? 'rgba(245,158,11,0.12)' : 'rgba(34,197,94,0.12)', color: isLearning ? 'var(--warn)' : 'var(--ok)', fontWeight: 600 }}>
                        {isLearning ? `Learning (${sData?.baselineProgress ?? 0}%)` : 'Baseline Calibrated'}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--muted2)' }}>
                        Readiness: {sData?.siteReadiness ?? 0}% · Events: {sData?.totalEvents ?? 0}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600 }}>
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: site.monitoring ? 'var(--ok)' : 'var(--muted)', animation: site.monitoring ? 'blink 1.5s infinite' : 'none' }} />
                      <span style={{ color: site.monitoring ? 'var(--ok)' : 'var(--muted)' }}>
                        {site.monitoring ? 'Monitoring Active' : 'Not Monitoring'}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', background: 'var(--surface2)', borderRadius: 6, padding: '3px 8px' }}>
                      {inc} incident{inc !== 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {viewTab === 'benchmark' && (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)', background: 'var(--surface2)', fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase' }}>
              Cross-Site Readiness &amp; Risk Benchmark
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted)', textAlign: 'left' }}>
                    <th style={{ padding: '10px 16px' }}>Site</th>
                    <th style={{ padding: '10px 16px' }}>Coverage</th>
                    <th style={{ padding: '10px 16px' }}>Clocks Reconciled</th>
                    <th style={{ padding: '10px 16px' }}>Readiness</th>
                    <th style={{ padding: '10px 16px' }}>Risk State</th>
                    <th style={{ padding: '10px 16px' }}>Incidents</th>
                  </tr>
                </thead>
                <tbody>
                  {state.sites.map(site => {
                    const sData = state.siteDataById[site.id];
                    const enabled = Object.values(site.sources).filter(Boolean).length;
                    const rec = sData?.clockProfiles.filter(c => c.reconciled).length ?? 0;
                    const totalC = sData?.clockProfiles.length ?? enabled;
                    return (
                      <tr key={site.id} onClick={() => openSite(site)} style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer' }}>
                        <td style={{ padding: '12px 16px', fontWeight: 600 }}>{site.name}</td>
                        <td style={{ padding: '12px 16px' }}>{enabled}/4 domains</td>
                        <td style={{ padding: '12px 16px' }}>{rec}/{totalC}</td>
                        <td style={{ padding: '12px 16px', color: 'var(--accent)', fontWeight: 700 }}>{sData?.siteReadiness ?? 0}%</td>
                        <td style={{ padding: '12px 16px' }}>{sData?.siteRisk || 'Low'}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 700 }}>{incCount(site)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {viewTab === 'partner' && (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>NSI / SSAIB Installer Partner Estate Console</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 16 }}>
              Single-screen gateway health, device profile matching, and open suspicion chains across client sites (25% partner margin model).
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {state.sites.map(site => {
                const sData = state.siteDataById[site.id];
                return (
                  <div key={site.id} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{site.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                        Edge Node: {site.edgeHardware || 'Jetson Orin Nano Super'} · CCTV: {site.cctvSystem || 'ONVIF'} · Access: {site.accessSystem || 'Paxton Net2'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span style={{ fontSize: 11, color: 'var(--ok)', fontWeight: 600 }}>● Gateway Online ({sData?.siteReadiness ?? 100}%)</span>
                      <span style={{ fontSize: 11, color: 'var(--muted2)' }}>{incCount(site)} open</span>
                      <button onClick={() => openSite(site)} style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                        Inspect →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <ConfirmModal
        open={Boolean(siteToDelete)}
        title="Remove Site"
        message={`Remove "${siteToDelete?.name || ''}" from your estate?`}
        detail="All isolated feeds, camera states, clock profiles, and incident history stored for this site will be deleted from this browser."
        confirmLabel="Remove Site"
        variant="danger"
        onConfirm={() => {
          if (siteToDelete) dispatch({ type: 'DELETE_SITE', id: siteToDelete.id });
        }}
        onClose={() => setSiteToDelete(null)}
      />
    </AppLayout>
  );
}
