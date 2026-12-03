'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { PLAN_CONFIG, getPlanConfig, PlanTier } from '@/lib/plans';
import AppLayout from '../AppLayout';
import ConfirmModal from '../ConfirmModal';
import { Settings } from '@/lib/settingsTypes';

function Toggle({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) {
  return (
    <div
      onClick={() => onChange(!checked)}
      style={{ width: 42, height: 23, borderRadius: 12, background: checked ? 'var(--ok)' : 'var(--border)', position: 'relative', cursor: 'pointer', transition: 'background 0.2s', flexShrink: 0 }}
    >
      <div style={{ position: 'absolute', top: 3, left: checked ? 21 : 3, width: 17, height: 17, borderRadius: '50%', background: '#fff', transition: 'left 0.2s' }} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
      <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)', background: 'var(--surface2)', fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>
        {title}
      </div>
      {children}
    </div>
  );
}

function Row({ label, sub, control }: { label: string; sub: string; control: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid var(--border)', gap: 16 }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{sub}</div>
      </div>
      {control}
    </div>
  );
}

function SettingsModal({
  title,
  children,
  onClose,
  primaryLabel,
  onPrimary,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  primaryLabel: string;
  onPrimary: () => void;
}) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 28, width: 500, maxWidth: '94vw', maxHeight: '80vh', overflowY: 'auto' }}>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 20 }}>{title}</div>
        {children}
        <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
          <button onClick={onClose} style={{ flex: 1, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 8, padding: '10px 16px', fontWeight: 600, cursor: 'pointer' }}>
            Cancel
          </button>
          <button onClick={onPrimary} style={{ flex: 1, background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 600, cursor: 'pointer' }}>
            {primaryLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SettingsScreen() {
  const { state, dispatch } = useStore();
  const [activeTab, setActiveTab] = useState<'billing' | 'general' | 'integrations' | 'notifications' | 'privacy' | 'system'>('billing');
  const [saved, setSaved] = useState(false);
  const [modal, setModal] = useState<'api' | 'slack' | 'teams' | 'webhooks' | 'payment' | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [apiKey] = useState('cpsl_live_key_uk_edge_01');
  const [slackWebhook, setSlackWebhook] = useState(state.settings.integrations.slack?.webhook || 'https://hooks.slack.com/services/...');
  const [teamsWebhook, setTeamsWebhook] = useState(state.settings.integrations.teams?.webhook || 'https://outlook.webhook.office.com/...');
  const [webhookUrl, setWebhookUrl] = useState(state.settings.integrations.webhooks?.webhook || 'https://your-webhook-url.co.uk/cpsl');
  const [cardNumber, setCardNumber] = useState('4242');

  const settings = state.settings;
  const plan = getPlanConfig(settings.subscriptionLevel);

  const updateSettings = (patch: Partial<Settings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', settings: patch });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const selectPlan = (tier: PlanTier) => {
    const nextCfg = PLAN_CONFIG[tier];
    dispatch({
      type: 'UPDATE_SETTINGS',
      settings: {
        subscriptionLevel: tier,
        dataRetention: Math.min(settings.dataRetention, nextCfg.maxRetentionDays),
      },
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const saveIntegration = (service: 'slack' | 'teams' | 'webhooks') => {
    const urlValue = service === 'slack' ? slackWebhook : service === 'teams' ? teamsWebhook : webhookUrl;
    updateSettings({
      integrations: {
        ...settings.integrations,
        [service]: { configured: true, webhook: urlValue, lastSync: new Date().toISOString() },
      },
    });
    setModal(null);
  };

  const tabs = [
    { id: 'billing', label: 'Plans & Scope' },
    { id: 'general', label: 'General' },
    { id: 'integrations', label: 'Integrations' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'privacy', label: 'Data & Privacy' },
    { id: 'system', label: 'System' },
  ] as const;

  return (
    <AppLayout active="settings">
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto', maxWidth: 940 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <div style={{ fontSize: 22, fontWeight: 800 }}>Settings &amp; Plan Configuration</div>
          {saved && <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ok)' }}>✓ Changes applied immediately</span>}
        </div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 24 }}>
          Switching plans updates the entire CPSL interface, site limits, retention, and reports immediately
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 12, flexWrap: 'wrap' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: 'none',
                border: 'none',
                padding: '8px 12px',
                fontSize: 13,
                fontWeight: 600,
                color: activeTab === tab.id ? 'var(--accent)' : 'var(--muted)',
                cursor: 'pointer',
                borderBottom: activeTab === tab.id ? '2px solid var(--accent)' : '2px solid transparent',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* PLANS & SCOPE TAB */}
        {activeTab === 'billing' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 14, marginBottom: 20 }}>
              {(['core', 'pro', 'multisite'] as PlanTier[]).map(tierId => {
                const cfg = PLAN_CONFIG[tierId];
                const isActive = plan.id === tierId;
                return (
                  <div
                    key={tierId}
                    onClick={() => selectPlan(tierId)}
                    style={{
                      background: isActive ? 'rgba(26,127,232,0.1)' : 'var(--surface)',
                      border: `2px solid ${isActive ? 'var(--accent)' : 'var(--border)'}`,
                      borderRadius: 12,
                      padding: 18,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 16, fontWeight: 800 }}>{cfg.name}</span>
                        {isActive && (
                          <span style={{ fontSize: 10, fontWeight: 800, background: 'var(--accent)', color: '#fff', padding: '2px 8px', borderRadius: 10 }}>
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--accent)', marginBottom: 10 }}>{cfg.priceLabel}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted2)', lineHeight: 1.6 }}>{cfg.summary}</div>
                    </div>
                    <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div>Sites: <strong>{cfg.hasMultiSite ? '4+ (Multi-site)' : '1 site only'}</strong></div>
                      <div>Cameras: <strong>Up to {cfg.maxCameras}</strong></div>
                      <div>Evidence packs: <strong>{cfg.evidencePackLimit ? `${cfg.evidencePackLimit}/year` : 'Unlimited'}</strong></div>
                      <div>Insurer report: <strong>{cfg.hasInsurerReport ? 'Included' : 'Pro+'}</strong></div>
                      <div>API &amp; Group view: <strong>{cfg.hasApiAccess ? 'Included' : 'Multi-site'}</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>

            <Section title="Payment Reference">
              <Row label="Billing Cycle" sub="Rolling monthly subscription (ex VAT)" control={<span style={{ fontSize: 12, color: 'var(--muted)' }}>Monthly</span>} />
              <Row label="Card / Direct Debit" sub="Visa" control={<span style={{ fontSize: 12, color: 'var(--muted)' }}>•••• {cardNumber.slice(-4)}</span>} />
              <Row
                label="Update Payment"
                sub="Change your billing method"
                control={<button onClick={() => setModal('payment')} style={{ background: 'rgba(26,127,232,0.1)', border: '1px solid rgba(26,127,232,0.3)', color: 'var(--accent)', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Update</button>}
              />
            </Section>
          </>
        )}

        {/* GENERAL TAB */}
        {activeTab === 'general' && (
          <>
            <Section title="Organisation Information">
              <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border)' }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Organisation / Portal Name</label>
                <input value={settings.siteName} onChange={e => updateSettings({ siteName: e.target.value })} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '10px 12px', fontSize: 13, outline: 'none' }} />
              </div>
              <div style={{ padding: '16px 18px' }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Primary Contact Email</label>
                <input value={settings.contactEmail} onChange={e => updateSettings({ contactEmail: e.target.value })} type="email" style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '10px 12px', fontSize: 13, outline: 'none' }} />
              </div>
            </Section>

            <Section title="Active Plan">
              <Row
                label="Subscription Plan"
                sub={plan.summary}
                control={
                  <select
                    value={plan.id}
                    onChange={e => selectPlan(e.target.value as PlanTier)}
                    style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text)', padding: '8px 12px', fontSize: 12, cursor: 'pointer' }}
                  >
                    <option value="core">Core (£199/mo · 1 site)</option>
                    <option value="pro">Pro (£449/mo · 1 site, 48 cams)</option>
                    <option value="multisite">Multi-site (£1,200/mo · 4+ sites)</option>
                  </select>
                }
              />
              <Row label="Platform Stage" sub="CPSL — TRL 4 Interactive Prototype" control={<span style={{ fontSize: 12, color: 'var(--muted)' }}>TRL 4</span>} />
            </Section>
          </>
        )}

        {/* INTEGRATIONS TAB */}
        {activeTab === 'integrations' && (
          <Section title="Connected Services">
            <Row
              label="Slack Integration"
              sub={settings.integrations.slack?.configured ? `Connected (${settings.integrations.slack.webhook})` : 'Not configured'}
              control={
                <button onClick={() => setModal('slack')} style={{ background: settings.integrations.slack?.configured ? 'rgba(34,197,94,0.1)' : 'rgba(26,127,232,0.1)', border: settings.integrations.slack?.configured ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(26,127,232,0.3)', color: settings.integrations.slack?.configured ? '#22c55e' : 'var(--accent)', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                  {settings.integrations.slack?.configured ? '✓ Configured' : 'Configure'}
                </button>
              }
            />
            <Row
              label="Microsoft Teams Integration"
              sub={settings.integrations.teams?.configured ? `Connected (${settings.integrations.teams.webhook})` : 'Not configured'}
              control={
                <button onClick={() => setModal('teams')} style={{ background: settings.integrations.teams?.configured ? 'rgba(34,197,94,0.1)' : 'rgba(26,127,232,0.1)', border: settings.integrations.teams?.configured ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(26,127,232,0.3)', color: settings.integrations.teams?.configured ? '#22c55e' : 'var(--accent)', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                  {settings.integrations.teams?.configured ? '✓ Configured' : 'Configure'}
                </button>
              }
            />
            <Row
              label="Custom Webhooks"
              sub={
                !plan.hasApiAccess
                  ? 'Requires Multi-site Plan (£1,200/mo)'
                  : settings.integrations.webhooks?.configured
                  ? `Enabled (${settings.integrations.webhooks.webhook})`
                  : 'Not configured'
              }
              control={
                plan.hasApiAccess ? (
                  <button onClick={() => setModal('webhooks')} style={{ background: settings.integrations.webhooks?.configured ? 'rgba(34,197,94,0.1)' : 'rgba(26,127,232,0.1)', border: settings.integrations.webhooks?.configured ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(26,127,232,0.3)', color: settings.integrations.webhooks?.configured ? '#22c55e' : 'var(--accent)', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                    {settings.integrations.webhooks?.configured ? '✓ Configured' : 'Configure'}
                  </button>
                ) : (
                  <button onClick={() => selectPlan('multisite')} style={{ background: 'rgba(139,92,246,0.14)', border: '1px solid rgba(139,92,246,0.35)', color: '#c4b5fd', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                    Upgrade to Multi-site
                  </button>
                )
              }
            />
          </Section>
        )}

        {/* NOTIFICATIONS TAB */}
        {activeTab === 'notifications' && (
          <Section title="Alert Preferences">
            <Row
              label="Email Alerts"
              sub="Send email notification when a Suspicion Chain fires"
              control={<Toggle checked={settings.notifications.emailAlerts} onChange={val => updateSettings({ notifications: { ...settings.notifications, emailAlerts: val } })} />}
            />
            <Row
              label="SMS Alerts"
              sub="Send SMS to duty manager for critical cross-domain incidents"
              control={<Toggle checked={settings.notifications.smsAlerts} onChange={val => updateSettings({ notifications: { ...settings.notifications, smsAlerts: val } })} />}
            />
            <Row
              label="In-App Notifications"
              sub="Highlight active suspicion chains across platform views"
              control={<Toggle checked={settings.notifications.incidentNotifications} onChange={val => updateSettings({ notifications: { ...settings.notifications, incidentNotifications: val } })} />}
            />
          </Section>
        )}

        {/* DATA & PRIVACY TAB */}
        {activeTab === 'privacy' && (
          <>
            <Section title="UK GDPR Data Retention (Enforced by Plan)">
              <Row
                label="Metadata Retention Period"
                sub={plan.maxRetentionDays === 90 ? 'Core plan: capped at 90 days (upgrade to Pro for 12-month retention)' : 'Pro / Multi-site: up to 365 days (12 months)'}
                control={
                  <select
                    value={Math.min(settings.dataRetention, plan.maxRetentionDays)}
                    onChange={e => updateSettings({ dataRetention: parseInt(e.target.value, 10) })}
                    style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text)', padding: '8px 12px', fontSize: 12, cursor: 'pointer' }}
                  >
                    <option value={30}>30 days</option>
                    <option value={90}>90 days</option>
                    {plan.maxRetentionDays >= 180 && <option value={180}>180 days</option>}
                    {plan.maxRetentionDays >= 365 && <option value={365}>365 days (12 months)</option>}
                  </select>
                }
              />
            </Section>
            <Section title="Privacy &amp; Data Sovereignty">
              <Row
                label="Edge-Only Raw Video &amp; Logs"
                sub="Raw video and packet payloads never leave site; UK cloud stores metadata &amp; evidence packs only"
                control={<span style={{ fontSize: 11, padding: '4px 8px', background: 'rgba(34,197,94,0.2)', borderRadius: 4, color: '#22c55e' }}>✓ Enforced</span>}
              />
              <Row
                label="Two-Factor / OTP Sign-In"
                sub={settings.twoFactorEnabled ? 'Enabled for shared site terminals' : 'Disabled'}
                control={<Toggle checked={settings.twoFactorEnabled} onChange={val => updateSettings({ twoFactorEnabled: val })} />}
              />
            </Section>
          </>
        )}

        {/* SYSTEM TAB */}
        {activeTab === 'system' && (
          <Section title="System Settings">
            <Row label="Signed in as" sub={state.user?.email || 'ashhar@cpsl.co.uk'} control={<span style={{ fontSize: 12, color: 'var(--muted)' }}>Active</span>} />
            <Row
              label="API Access"
              sub={plan.hasApiAccess ? 'Manage API keys for Multi-site & partner integrations' : 'Locked on Core / Pro — available on Multi-site plan'}
              control={
                plan.hasApiAccess ? (
                  <button onClick={() => setModal('api')} style={{ background: 'rgba(26,127,232,0.1)', border: '1px solid rgba(26,127,232,0.3)', color: 'var(--accent)', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                    Manage
                  </button>
                ) : (
                  <button onClick={() => selectPlan('multisite')} style={{ background: 'rgba(139,92,246,0.14)', border: '1px solid rgba(139,92,246,0.35)', color: '#c4b5fd', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                    Multi-site Only
                  </button>
                )
              }
            />
            <Row
              label="Session Timeout"
              sub="Automatically log out after inactivity on shared terminals"
              control={
                <select
                  value={settings.sessionTimeout || '30'}
                  onChange={e => updateSettings({ sessionTimeout: e.target.value })}
                  style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text)', padding: '8px 12px', fontSize: 12, cursor: 'pointer' }}
                >
                  <option value="15">15 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="60">1 hour</option>
                  <option value="never">Never</option>
                </select>
              }
            />
            <Row
              label="Reset Demo Storage"
              sub="Clear cached localStorage sites &amp; incidents and restore clean 3-site defaults"
              control={
                <button
                  onClick={() => setConfirmResetOpen(true)}
                  style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--warn)', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                >
                  Reset Data
                </button>
              }
            />
            <Row
              label="Logout"
              sub="Stop active demo monitoring and return to sign-in"
              control={<button onClick={() => dispatch({ type: 'LOGOUT' })} style={{ background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', color: '#dc2626', borderRadius: 6, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Logout</button>}
            />
          </Section>
        )}
      </div>

      {modal === 'api' && (
        <SettingsModal
          title="API Keys (Multi-Site Plan)"
          onClose={() => setModal(null)}
          primaryLabel="Copy & Close"
          onPrimary={() => {
            navigator.clipboard?.writeText(apiKey);
            setModal(null);
          }}
        >
          <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>Prototype Integration Key</div>
            <div style={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all', color: 'var(--text)' }}>{apiKey}</div>
          </div>
        </SettingsModal>
      )}

      {modal === 'slack' && (
        <SettingsModal title="Configure Slack" onClose={() => setModal(null)} primaryLabel="Save Integration" onPrimary={() => saveIntegration('slack')}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Webhook URL</label>
          <input value={slackWebhook} onChange={e => setSlackWebhook(e.target.value)} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '10px 12px', fontSize: 12, outline: 'none' }} />
        </SettingsModal>
      )}

      {modal === 'teams' && (
        <SettingsModal title="Configure Teams" onClose={() => setModal(null)} primaryLabel="Save Integration" onPrimary={() => saveIntegration('teams')}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Webhook URL</label>
          <input value={teamsWebhook} onChange={e => setTeamsWebhook(e.target.value)} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '10px 12px', fontSize: 12, outline: 'none' }} />
        </SettingsModal>
      )}

      {modal === 'webhooks' && (
        <SettingsModal title="Configure Webhooks" onClose={() => setModal(null)} primaryLabel="Save Integration" onPrimary={() => saveIntegration('webhooks')}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Webhook Endpoint URL</label>
          <input value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '10px 12px', fontSize: 12, outline: 'none' }} />
        </SettingsModal>
      )}

      {modal === 'payment' && (
        <SettingsModal title="Update Payment Reference" onClose={() => setModal(null)} primaryLabel="Update Card" onPrimary={() => setModal(null)}>
          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Card Ending Digits</label>
          <input value={cardNumber} onChange={e => setCardNumber(e.target.value)} style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', padding: '10px 12px', fontSize: 12, outline: 'none' }} />
        </SettingsModal>
      )}

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset Demo Storage"
        message="Reset all local demo sites, telemetry caches, and recorded incidents?"
        detail="This restores the clean 3-site default dataset and clears any custom sites created in this browser."
        confirmLabel="Reset Demo Data"
        variant="danger"
        onConfirm={() => dispatch({ type: 'RESET_DEMO_STORAGE' })}
        onClose={() => setConfirmResetOpen(false)}
      />
    </AppLayout>
  );
}
