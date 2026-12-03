'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { getPlanConfig, getVisibleSites } from '@/lib/plans';
import AppLayout from '../AppLayout';
import SiteFilterDropdown from '../SiteFilterDropdown';
import ConfirmModal from '../ConfirmModal';
import { generateReport, generateInsurerReport } from '@/lib/report';
import { createInitialSiteData } from '@/lib/siteEngine';
import { Incident } from '@/lib/types';

export default function ReportsScreen() {
  const { state, dispatch } = useStore();
  const [packLimitModalOpen, setPackLimitModalOpen] = useState(false);
  const plan = getPlanConfig(state.settings.subscriptionLevel);
  const visibleSites = getVisibleSites(state.sites, state.activeSite, plan.id);

  const effectiveSelected =
    !plan.hasMultiSite || visibleSites.length <= 1
      ? visibleSites.map(s => s.id)
      : state.selectedSiteIds.length > 0
      ? state.selectedSiteIds.filter(id => visibleSites.some(s => s.id === id))
      : state.activeSite
      ? [state.activeSite.id]
      : visibleSites[0]
      ? [visibleSites[0].id]
      : [];

  const selectedSet = new Set(effectiveSelected);
  const selectedSites = visibleSites.filter(s => selectedSet.has(s.id));
  const selectedNameSet = new Set(selectedSites.map(s => s.name));

  const scoped = state.allIncidents.filter(i =>
    i.siteId ? selectedSet.has(i.siteId) : selectedNameSet.has(i.siteName)
  );

  const incidents = [...scoped].reverse();
  const activeSite = selectedSites[0] || state.activeSite || visibleSites[0];
  const activeSiteData = activeSite ? state.siteDataById[activeSite.id] || createInitialSiteData(activeSite) : null;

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

  const openDetail = (inc: Incident) => {
    dispatch({ type: 'SET_DETAIL_INCIDENT', incident: inc });
    dispatch({ type: 'SET_SCREEN', screen: 'incidentDetail' });
  };
  const openModal = (inc: Incident) => dispatch({ type: 'SET_MODAL_INCIDENT', incident: inc });
  const sevIcon = (s: string) => (s === 'critical' ? '🔴' : s === 'high' ? '🟠' : '🟡');

  return (
    <AppLayout active="reports">
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Sealed Evidence Packs &amp; Reports</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              {selectedSites.length === 1
                ? `${selectedSites[0].name} · ${plan.name} Plan`
                : `Showing reports for ${selectedSites.length} selected sites (${plan.name} Plan)`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <SiteFilterDropdown />
            {activeSite && activeSiteData && (
              plan.hasInsurerReport ? (
                <button
                  onClick={() => generateInsurerReport(activeSite, activeSiteData, scoped)}
                  style={{ background: 'rgba(34,197,94,0.14)', border: '1px solid rgba(34,197,94,0.35)', color: 'var(--ok)', borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  🛡 Export Insurer Risk Report
                </button>
              ) : (
                <button
                  onClick={() => dispatch({ type: 'UPDATE_SETTINGS', settings: { subscriptionLevel: 'pro' } })}
                  style={{ background: 'rgba(139,92,246,0.14)', border: '1px solid rgba(139,92,246,0.35)', color: '#c4b5fd', borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  🔒 Insurer Report (Pro+)
                </button>
              )
            )}
          </div>
        </div>

        {/* Plan allowance bar */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 12, color: 'var(--muted2)' }}>
            <strong>{plan.name} Plan Allowance:</strong>{' '}
            {plan.evidencePackLimit !== null
              ? `${state.evidencePacksExported} of ${plan.evidencePackLimit} annual evidence packs exported · ${plan.maxRetentionDays}-day retention`
              : `Unlimited evidence packs + Insurer Risk Evidence Report · ${plan.maxRetentionDays}-day retention`}
          </div>
          {packLimitReached && (
            <button
              onClick={() => dispatch({ type: 'UPDATE_SETTINGS', settings: { subscriptionLevel: 'pro' } })}
              style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 6, padding: '5px 12px', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
            >
              Upgrade to Pro for Unlimited →
            </button>
          )}
        </div>

        {incidents.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', borderRadius: 12, border: '1px dashed var(--border)' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
              No incident reports for {selectedSites.length === 1 ? selectedSites[0].name : 'selected sites'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 24 }}>
              Only reports for the active/selected site appear here. Simulate an incident on the Dashboard to generate an evidence pack.
            </div>
            <button
              onClick={() => dispatch({ type: 'SET_SCREEN', screen: 'dashboard' })}
              style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
            >
              → Open Dashboard
            </button>
          </div>
        ) : (
          incidents.map(s => (
            <div key={s.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, marginBottom: 12, display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ width: 44, height: 44, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0, background: s.severity === 'critical' ? 'rgba(239,68,68,0.12)' : s.severity === 'high' ? 'rgba(245,158,11,0.12)' : 'rgba(26,127,232,0.12)' }}>
                {sevIcon(s.severity)}
              </div>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{s.title}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>
                  {s.id} &nbsp;·&nbsp; {s.siteName} &nbsp;·&nbsp; {s.time} {s.merkleRoot ? `· Seal: ${s.merkleRoot}` : ''}
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, fontWeight: 600, background: s.severity === 'critical' ? 'rgba(239,68,68,0.15)' : s.severity === 'high' ? 'rgba(245,158,11,0.15)' : 'rgba(26,127,232,0.15)', color: s.severity === 'critical' ? 'var(--danger)' : s.severity === 'high' ? 'var(--warn)' : 'var(--accent)' }}>
                    {s.severity.toUpperCase()}
                  </span>
                  {s.chain.map((e, idx) => (
                    <span key={`${e.domain}-${idx}`} style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: 'var(--surface2)', color: 'var(--muted2)', fontWeight: 600 }}>
                      {e.domain.toUpperCase()} [{e.evidenceTag || 'O'}]
                    </span>
                  ))}
                  <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: 'rgba(139,92,246,0.12)', color: 'var(--chain)', fontWeight: 600 }}>{s.classification}</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, alignItems: 'flex-end', flexShrink: 0 }}>
                <button
                  onClick={() => handleExportPack(s)}
                  style={{ background: packLimitReached ? 'var(--surface2)' : 'var(--accent)', color: packLimitReached ? 'var(--muted)' : '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
                >
                  {packLimitReached ? '🔒 Limit Reached (2/2)' : '📥 Export Evidence Pack'}
                </button>
                <button onClick={() => openDetail(s)} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 8, padding: '6px 16px', fontSize: 12, cursor: 'pointer' }}>
                  📄 Full Detail
                </button>
                <button onClick={() => openModal(s)} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 8, padding: '6px 16px', fontSize: 12, cursor: 'pointer' }}>
                  🔍 Quick View
                </button>
                <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'right' }}>Conf: {s.confidence}% · {s.chain.length} steps</div>
              </div>
            </div>
          ))
        )}
      </div>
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
    </AppLayout>
  );
}
