'use client';

import { useState } from 'react';
import Sidebar from './Sidebar';
import { Screen } from '@/lib/types';
import { useStore } from '@/lib/store';
import { getPlanConfig } from '@/lib/plans';

export default function AppLayout({ active, children }: { active: Screen; children: React.ReactNode }) {
  const { state, dispatch } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const monitoring = state.monitoring;
  const plan = getPlanConfig(state.settings.subscriptionLevel);
  const monitoredSite = monitoring.activeSiteId
    ? state.sites.find(s => s.id === monitoring.activeSiteId)
    : null;

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>
      <div
        className={`cpsl-mobile-backdrop${mobileOpen ? ' open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />
      <Sidebar active={active} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="cpsl-main">
        {/* Mobile top header */}
        <div className="cpsl-mobile-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={() => setMobileOpen(true)}
              style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 6, padding: '6px 10px', fontSize: 14, cursor: 'pointer' }}
              aria-label="Open menu"
            >
              ☰
            </button>
            <div style={{ fontWeight: 800, fontSize: 14 }}>CPSL</div>
            <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 6, background: 'rgba(26,127,232,0.14)', color: 'var(--accent)', fontWeight: 700 }}>
              {plan.badgeLabel}
            </span>
          </div>
          {state.activeSite && (
            <div style={{ fontSize: 11, color: 'var(--muted)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {state.activeSite.name}
            </div>
          )}
        </div>

        {monitoring.isActive && monitoredSite && (
          <div
            style={{
              background: 'linear-gradient(90deg, rgba(34,197,94,0.1) 0%, rgba(34,197,94,0.05) 100%)',
              borderBottom: '1px solid rgba(34,197,94,0.3)',
              padding: '8px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text)',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(34,197,94,0.15)', padding: '4px 10px', borderRadius: 6, color: '#22c55e' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', animation: 'blink 1.5s infinite' }} />
                MONITORING ACTIVE
              </div>
              <span style={{ color: 'var(--muted)' }}>
                Elapsed: <span style={{ color: '#22c55e', fontWeight: 700 }}>{formatTime(monitoring.elapsedSeconds)}</span>
              </span>
              <span style={{ color: 'var(--muted)' }}>
                • Site: <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{monitoredSite.name}</span>
              </span>
            </div>
            <button
              onClick={() => {
                dispatch({ type: 'SET_ACTIVE_SITE', site: monitoredSite });
                dispatch({ type: 'SET_SCREEN', screen: 'dashboard' });
              }}
              style={{ background: 'rgba(26,127,232,0.14)', border: '1px solid rgba(26,127,232,0.35)', color: 'var(--accent)', borderRadius: 6, padding: '4px 10px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
            >
              Open Monitored Site →
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
