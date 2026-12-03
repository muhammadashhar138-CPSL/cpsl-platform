'use client';

import { useStore } from '@/lib/store';
import { getPlanConfig, getVisibleSites } from '@/lib/plans';
import { Screen } from '@/lib/types';

interface NavItem {
  screen: Screen;
  label: string;
  icon: string;
  multiSiteOnly?: boolean;
}

const navItems: NavItem[] = [
  { screen: 'dashboard', label: 'Dashboard', icon: '⬡' },
  { screen: 'incidentQueue', label: 'Incident Queue', icon: '⚠' },
  { screen: 'dataSources', label: 'Data Sources', icon: '◈' },
  { screen: 'siteBaselines', label: 'Site Baselines', icon: '◎' },
  { screen: 'alertRules', label: 'Alert Rules', icon: '⚡' },
  { screen: 'multiSite', label: 'Multi-Site', icon: '⊞', multiSiteOnly: true },
  { screen: 'reports', label: 'Reports', icon: '☰' },
  { screen: 'teamRoles', label: 'Team & Roles', icon: '👥' },
  { screen: 'settings', label: 'Settings', icon: '⚙' },
];

export default function Sidebar({
  active,
  mobileOpen = false,
  onClose,
}: {
  active: Screen;
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const { state, dispatch } = useStore();
  const plan = getPlanConfig(state.settings.subscriptionLevel);
  const visibleSites = getVisibleSites(state.sites, state.activeSite, plan.id);

  // Scope badge strictly to the visible/selected site(s)
  const scopedIds = new Set(
    !plan.hasMultiSite || visibleSites.length <= 1
      ? visibleSites.map(s => s.id)
      : state.selectedSiteIds.length > 0
      ? state.selectedSiteIds.filter(id => visibleSites.some(s => s.id === id))
      : state.activeSite
      ? [state.activeSite.id]
      : []
  );
  const scopedNames = new Set(visibleSites.filter(s => scopedIds.has(s.id)).map(s => s.name));

  const incidentCount = state.allIncidents.filter(
    i => i.severity === 'critical' && (i.siteId ? scopedIds.has(i.siteId) : scopedNames.has(i.siteName))
  ).length;

  const nav = (s: Screen) => {
    dispatch({ type: 'SET_SCREEN', screen: s });
    onClose?.();
  };

  const displayName = state.user?.name || 'Muhammad Ashhar';
  const initials = displayName
    .split(' ')
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const planColors = {
    core: { bg: 'rgba(245,158,11,0.14)', border: 'rgba(245,158,11,0.35)', text: 'var(--warn)' },
    pro: { bg: 'rgba(26,127,232,0.14)', border: 'rgba(26,127,232,0.35)', text: 'var(--accent)' },
    multisite: { bg: 'rgba(139,92,246,0.16)', border: 'rgba(139,92,246,0.4)', text: '#c4b5fd' },
  }[plan.id];

  const visibleNavItems = navItems.filter(item => !item.multiSiteOnly || plan.hasMultiSite);

  return (
    <aside
      className={`cpsl-sidebar${mobileOpen ? ' open' : ''}`}
      style={{
        background: 'var(--surface)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        overflowY: 'auto',
      }}
    >
      {/* Brand + Plan pill */}
      <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{ width: 34, height: 34, background: 'var(--accent)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 15, color: '#fff', flexShrink: 0 }}>
            C
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)', letterSpacing: 0.3 }}>CPSL</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: 0.5 }}>TRL 4 · Edge Intelligence</div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="cpsl-mobile-bar"
              style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: 16, cursor: 'pointer', padding: 4 }}
              aria-label="Close navigation"
            >
              ✕
            </button>
          )}
        </div>
        <button
          onClick={() => nav('settings')}
          title="Change subscription plan in Settings"
          style={{
            width: '100%',
            background: planColors.bg,
            border: `1px solid ${planColors.border}`,
            color: planColors.text,
            borderRadius: 6,
            padding: '5px 8px',
            fontSize: 9.5,
            fontWeight: 800,
            letterSpacing: 0.3,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ whiteSpace: 'nowrap' }}>{plan.badgeLabel}</span>
          <span style={{ opacity: 0.85, whiteSpace: 'nowrap' }}>{plan.hasMultiSite ? '4+ Sites' : '1 Site'}</span>
        </button>
      </div>

      {/* Site switcher (ONLY shown on Multi-site plan with >1 site) */}
      {plan.hasMultiSite && visibleSites.length > 1 && (
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 5 }}>
            Active Site ({visibleSites.length} total)
          </div>
          <select
            value={state.activeSite?.id || visibleSites[0]?.id || ''}
            onChange={e => {
              const target = visibleSites.find(s => s.id === e.target.value);
              if (target) dispatch({ type: 'SET_ACTIVE_SITE', site: target });
            }}
            style={{
              width: '100%',
              background: 'var(--surface2)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              color: 'var(--text)',
              padding: '6px 8px',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            {visibleSites.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Nav items */}
      <nav style={{ flex: 1, padding: '10px 0' }}>
        {visibleNavItems.map(item => {
          const isActive = active === item.screen;
          const isBadged = item.screen === 'incidentQueue' && incidentCount > 0;
          return (
            <div
              key={item.screen}
              onClick={() => nav(item.screen)}
              style={{
                padding: '10px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                color: isActive ? 'var(--accent)' : 'var(--muted2)',
                background: isActive ? 'rgba(26,127,232,0.08)' : 'transparent',
                borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
                fontSize: 13,
                fontWeight: isActive ? 600 : 400,
                transition: 'all 0.15s',
                position: 'relative',
              }}
            >
              <span style={{ fontSize: 14, width: 18, textAlign: 'center', flexShrink: 0 }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {isBadged && (
                <div style={{ background: 'var(--danger)', color: '#fff', fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 8, minWidth: 16, textAlign: 'center' }}>
                  {incidentCount}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom links */}
      <div style={{ padding: '8px 0', borderTop: '1px solid var(--border)' }}>
        {([['about', '◉', 'About CPSL'], ['help', '?', 'Help']] as const).map(([sc, ic, lb]) => (
          <div
            key={sc}
            onClick={() => nav(sc)}
            style={{
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              cursor: 'pointer',
              color: active === sc ? 'var(--accent)' : 'var(--muted)',
              fontSize: 12,
              borderLeft: active === sc ? '2px solid var(--accent)' : '2px solid transparent',
              background: active === sc ? 'rgba(26,127,232,0.06)' : 'transparent',
            }}
          >
            <span style={{ fontSize: 13, width: 18, textAlign: 'center' }}>{ic}</span>
            <span>{lb}</span>
          </div>
        ))}
      </div>

      {/* User section */}
      <div style={{ borderTop: '1px solid var(--border)', padding: '12px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 8 }} onClick={() => nav('profile')}>
          <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, color: '#fff', flexShrink: 0 }}>
            {initials}
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)', lineHeight: 1.3 }}>{displayName}</div>
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>Admin</div>
          </div>
        </div>
        <button
          onClick={() => dispatch({ type: 'LOGOUT' })}
          style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: 'var(--muted)', borderRadius: 6, padding: '5px 0', fontSize: 11, cursor: 'pointer' }}
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
