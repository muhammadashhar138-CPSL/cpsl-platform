'use client';

import { useState, useRef, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { getPlanConfig, getVisibleSites } from '@/lib/plans';

export default function SiteFilterDropdown() {
  const { state, dispatch } = useStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const plan = getPlanConfig(state.settings.subscriptionLevel);
  const visibleSites = getVisibleSites(state.sites, state.activeSite, plan.id);

  // Single-site plans (Core / Pro) or single registered site: never show multi-site dropdown
  if (!plan.hasMultiSite || visibleSites.length <= 1) {
    return null;
  }

  const effectiveSelected =
    state.selectedSiteIds.length > 0
      ? state.selectedSiteIds.filter(id => visibleSites.some(s => s.id === id))
      : state.activeSite
      ? [state.activeSite.id]
      : [visibleSites[0].id];

  const allSelected = effectiveSelected.length === visibleSites.length;

  const getSiteIncidentCount = (siteId: string, siteName: string) =>
    state.allIncidents.filter(i => i.siteId === siteId || (!i.siteId && i.siteName === siteName)).length;

  const toggleSite = (siteId: string) => {
    const isChecked = effectiveSelected.includes(siteId);
    if (isChecked) {
      if (effectiveSelected.length === 1) return;
      dispatch({ type: 'SET_SELECTED_SITE_IDS', siteIds: effectiveSelected.filter(id => id !== siteId) });
    } else {
      dispatch({ type: 'SET_SELECTED_SITE_IDS', siteIds: [...effectiveSelected, siteId] });
    }
  };

  const selectOnlySite = (siteId: string) => {
    const target = visibleSites.find(s => s.id === siteId);
    if (target) {
      dispatch({ type: 'SET_ACTIVE_SITE', site: target });
    } else {
      dispatch({ type: 'SET_SELECTED_SITE_IDS', siteIds: [siteId] });
    }
    setOpen(false);
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      const fallbackId = state.activeSite?.id || visibleSites[0].id;
      dispatch({ type: 'SET_SELECTED_SITE_IDS', siteIds: [fallbackId] });
    } else {
      dispatch({ type: 'SET_SELECTED_SITE_IDS', siteIds: visibleSites.map(s => s.id) });
    }
  };

  const labelText = (() => {
    if (allSelected) return `All Sites (${visibleSites.length})`;
    if (effectiveSelected.length === 1) {
      const onlySite = visibleSites.find(s => s.id === effectiveSelected[0]);
      return onlySite ? onlySite.name : '1 site selected';
    }
    return `${effectiveSelected.length} of ${visibleSites.length} sites selected`;
  })();

  return (
    <div ref={containerRef} style={{ position: 'relative', minWidth: 250 }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%',
          background: 'var(--surface)',
          border: `1px solid ${open ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 8,
          color: 'var(--text)',
          padding: '8px 12px',
          fontSize: 12,
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          📍 {labelText}
        </span>
        <span style={{ color: 'var(--muted)', fontSize: 11, flexShrink: 0 }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            minWidth: 330,
            maxWidth: 420,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
            zIndex: 120,
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', background: 'var(--surface2)', fontSize: 10, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
            Filter By Registered Site (Multi-Site)
          </div>

          <div
            onClick={toggleSelectAll}
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              cursor: 'pointer',
              background: allSelected ? 'rgba(26,127,232,0.08)' : 'transparent',
            }}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: 4,
                border: `2px solid ${allSelected ? 'var(--accent)' : 'var(--border)'}`,
                background: allSelected ? 'var(--accent)' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 10,
                color: '#fff',
                flexShrink: 0,
              }}
            >
              {allSelected ? '✓' : ''}
            </div>
            <div style={{ flex: 1, fontSize: 12, fontWeight: 700 }}>Select All Sites ({visibleSites.length})</div>
          </div>

          <div style={{ maxHeight: 280, overflowY: 'auto' }}>
            {visibleSites.map(site => {
              const checked = effectiveSelected.includes(site.id);
              const count = getSiteIncidentCount(site.id, site.name);
              return (
                <div
                  key={site.id}
                  style={{
                    padding: '9px 14px',
                    borderBottom: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    background: checked ? 'rgba(26,127,232,0.05)' : 'transparent',
                  }}
                >
                  <div
                    onClick={() => toggleSite(site.id)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, cursor: 'pointer' }}
                  >
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 4,
                        border: `2px solid ${checked ? 'var(--accent)' : 'var(--border)'}`,
                        background: checked ? 'var(--accent)' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 10,
                        color: '#fff',
                        flexShrink: 0,
                      }}
                    >
                      {checked ? '✓' : ''}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {site.name}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--muted)' }}>
                        {site.city} · {count} incident{count !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectOnlySite(site.id)}
                    style={{
                      background: 'var(--surface2)',
                      border: '1px solid var(--border)',
                      color: 'var(--accent)',
                      borderRadius: 5,
                      padding: '3px 8px',
                      fontSize: 10,
                      fontWeight: 600,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    Only
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
