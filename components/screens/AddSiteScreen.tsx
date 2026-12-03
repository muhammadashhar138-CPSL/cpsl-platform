'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { getPlanConfig } from '@/lib/plans';
import AppLayout from '../AppLayout';
import { Domain, Screen, Site, SiteType } from '@/lib/types';

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--surface2)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  color: 'var(--text)',
  padding: '10px 14px',
  outline: 'none',
  fontSize: 13,
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', letterSpacing: 0.8, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function WizFooter({
  onBack,
  backLabel = '← Back',
  onNext,
  nextLabel = 'Next →',
  nextGreen = false,
}: {
  onBack: () => void;
  backLabel?: string;
  onNext: () => void;
  nextLabel?: string;
  nextGreen?: boolean;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
      <button onClick={onBack} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 8, padding: '9px 20px', fontWeight: 500, cursor: 'pointer', fontSize: 13 }}>
        {backLabel}
      </button>
      <button onClick={onNext} style={{ background: nextGreen ? 'var(--ok)' : 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 22px', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>
        {nextLabel}
      </button>
    </div>
  );
}

export default function AddSiteScreen() {
  const { state, dispatch } = useStore();
  const plan = getPlanConfig(state.settings.subscriptionLevel);
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [type, setType] = useState<SiteType | ''>('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [contact, setContact] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [operatingHours, setOperatingHours] = useState('07:00–19:00');
  const [cameraCount, setCameraCount] = useState(6);
  const [cctvSystem, setCctvSystem] = useState('Hikvision');
  const [accessSystem, setAccessSystem] = useState('Paxton Net2');
  const [edgeHardware, setEdgeHardware] = useState('NVIDIA Jetson Orin Nano Super');
  const [formError, setFormError] = useState('');
  const [sources, setSources] = useState<Record<Domain, boolean>>({
    cctv: true,
    access: true,
    machine: true,
    network: true,
  });

  const isSiteCapReached = state.sites.length >= plan.maxSites;
  const nav = (s: Screen) => dispatch({ type: 'SET_SCREEN', screen: s });

  const next = () => {
    if (step === 1) {
      if (!name.trim()) { setFormError('Please enter a site name.'); return; }
      if (!type) { setFormError('Please select a site type.'); return; }
      if (!city.trim()) { setFormError('Please enter a city or location.'); return; }
    }
    if (step === 2 && !Object.values(sources).some(Boolean)) {
      setFormError('Select at least one data source.');
      return;
    }
    setFormError('');
    setStep(s => s + 1);
  };

  const create = () => {
    const site: Site = {
      id: `site-${Date.now()}`,
      name: name.trim(),
      type: type as SiteType,
      city: city.trim(),
      address: address.trim(),
      contact: contact.trim(),
      contactEmail: contactEmail.trim(),
      sources,
      monitoring: false,
      created: new Date().toISOString(),
      cctvSystem,
      accessSystem,
      edgeHardware,
      operatingHours,
      cameraCount: sources.cctv ? Math.min(cameraCount, plan.maxCameras) : 0,
      baselineDay: 0,
    };
    dispatch({ type: 'ADD_SITE', site, openImmediately: true });
    nav('dashboard');
  };

  const sourceItems = [
    { key: 'cctv' as Domain, icon: '📷', label: 'CCTV Metadata', sub: `Up to ${plan.maxCameras} cameras on ${plan.name} — video stays on site` },
    { key: 'access' as Domain, icon: '🔑', label: 'Access Control', sub: `${plan.accessPanelsLabel} — tokenised IDs only` },
    { key: 'machine' as Domain, icon: '⚙️', label: 'Machine Telemetry', sub: 'PLC/diagnostic logs, start/stop events' },
    { key: 'network' as Domain, icon: '🌐', label: 'Network Telemetry', sub: 'Flow records, DHCP/syslog — no packet payloads' },
  ];

  const cameraOptions = plan.maxCameras >= 48 ? [4, 8, 12, 16, 24, 32, 48] : [4, 6, 8, 12, 16];

  const stepDot = (n: number): React.CSSProperties => ({
    width: 28,
    height: 28,
    borderRadius: '50%',
    background: n < step ? 'var(--ok)' : n === step ? 'var(--accent)' : 'var(--surface2)',
    border: `2px solid ${n < step ? 'var(--ok)' : n === step ? 'var(--accent)' : 'var(--border)'}`,
    color: n <= step ? '#fff' : 'var(--muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 12,
    fontWeight: 700,
    flexShrink: 0,
  });

  return (
    <AppLayout active={plan.hasMultiSite ? 'multiSite' : 'dashboard'}>
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
          <button onClick={() => nav(plan.hasMultiSite ? 'multiSite' : 'dashboard')} style={{ background: 'none', border: '1px solid var(--border)', color: 'var(--muted)', borderRadius: 6, padding: '5px 12px', fontSize: 12, cursor: 'pointer' }}>
            ← Back
          </button>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Add New Site ({plan.name} Plan)</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Creates a completely isolated site profile starting in Day-0 Learning Mode</div>
          </div>
        </div>

        <div style={{ maxWidth: 660 }}>
          {isSiteCapReached && (
            <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.35)', borderRadius: 12, padding: 18, marginBottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--warn)', marginBottom: 4 }}>
                  {plan.name} Plan ({plan.priceLabel}) Supports 1 Site Only
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Your account is currently on a single-site plan with {state.sites.length} site configured. Switch to Multi-site (£1,200 / 4 sites) to register additional sites.
                </div>
              </div>
              <button
                onClick={() => dispatch({ type: 'UPDATE_SETTINGS', settings: { subscriptionLevel: 'multisite' } })}
                style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
              >
                Switch to Multi-site Plan →
              </button>
            </div>
          )}

          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: 28, opacity: isSiteCapReached ? 0.5 : 1, pointerEvents: isSiteCapReached ? 'none' : 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 28 }}>
              {[1, 2, 3].map((n, idx) => (
                <div key={n} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={stepDot(n)}>{n < step ? '✓' : n}</div>
                    <span style={{ fontSize: 12, fontWeight: 500, color: n === step ? 'var(--text)' : 'var(--muted)' }}>
                      {['Site Details', 'Data Sources', 'Confirm'][idx]}
                    </span>
                  </div>
                  {idx < 2 && <div style={{ flex: 1, height: 1, background: 'var(--border)', margin: '0 12px' }} />}
                </div>
              ))}
            </div>

            {step === 1 && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Site Details</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 20 }}>Each site receives its own isolated telemetry store, cameras, and clock profile.</div>
                <Field label="Site Name *">
                  <input value={name} onChange={e => { setName(e.target.value); setFormError(''); }} style={inputStyle} placeholder="e.g. Midlands Auto Service — Coventry" />
                </Field>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <Field label="Site Type *">
                    <select value={type} onChange={e => { setType(e.target.value as SiteType); setFormError(''); }} style={{ ...inputStyle, cursor: 'pointer' }}>
                      <option value="">Select type...</option>
                      <option value="warehouse">Warehouse</option>
                      <option value="workshop">Vehicle Workshop</option>
                      <option value="logistics">Logistics Hub</option>
                      <option value="supply">Supply Chain / Manufacturer</option>
                    </select>
                  </Field>
                  <Field label="City / Location *">
                    <input value={city} onChange={e => { setCity(e.target.value); setFormError(''); }} style={inputStyle} placeholder="e.g. Coventry" />
                  </Field>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <Field label="Shift / Operating Window">
                    <select value={operatingHours} onChange={e => setOperatingHours(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                      <option value="07:00–19:00">07:00–19:00 (Day Shift)</option>
                      <option value="06:00–22:00">06:00–22:00 (Extended)</option>
                      <option value="08:00–18:00">08:00–18:00 (Workshop Hours)</option>
                      <option value="24/7">24/7 Operations</option>
                    </select>
                  </Field>
                  <Field label="Site Address">
                    <input value={address} onChange={e => setAddress(e.target.value)} style={inputStyle} placeholder="Industrial estate / street" />
                  </Field>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <Field label="Site Contact Person">
                    <input value={contact} onChange={e => setContact(e.target.value)} style={inputStyle} placeholder="Site manager name" />
                  </Field>
                  <Field label="Contact Email">
                    <input value={contactEmail} onChange={e => setContactEmail(e.target.value)} style={inputStyle} placeholder="manager@company.co.uk" />
                  </Field>
                </div>
                {formError && (
                  <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', borderRadius: 8, padding: '10px 12px', fontSize: 12, marginTop: 6 }}>
                    {formError}
                  </div>
                )}
                <WizFooter onBack={() => { setFormError(''); nav(plan.hasMultiSite ? 'multiSite' : 'dashboard'); }} backLabel="Cancel" onNext={next} nextLabel="Next: Data Sources →" />
              </>
            )}

            {step === 2 && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Data Sources &amp; Hardware ({plan.name} Limits)</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 20 }}>
                  {plan.name} supports up to {plan.maxCameras} cameras and {plan.accessPanelsLabel}. Disabled sources are tracked in the Gap Ledger.
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                  {sourceItems.map(({ key, icon, label, sub }) => (
                    <div
                      key={key}
                      onClick={() => {
                        setSources(p => ({ ...p, [key]: !p[key] }));
                        setFormError('');
                      }}
                      style={{
                        background: sources[key] ? 'rgba(26,127,232,0.07)' : 'var(--surface2)',
                        border: `2px solid ${sources[key] ? 'var(--accent)' : 'var(--border)'}`,
                        borderRadius: 10,
                        padding: 14,
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                        <span style={{ fontSize: 18 }}>{icon}</span>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
                        <div style={{ marginLeft: 'auto', width: 16, height: 16, borderRadius: 4, border: `2px solid ${sources[key] ? 'var(--accent)' : 'var(--border)'}`, background: sources[key] ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#fff' }}>
                          {sources[key] ? '✓' : ''}
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{sub}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 14 }}>
                  <Field label="CCTV System">
                    <select value={cctvSystem} onChange={e => setCctvSystem(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                      <option>Hikvision</option>
                      <option>Dahua</option>
                      <option>Axis</option>
                      <option>Generic ONVIF</option>
                    </select>
                  </Field>
                  <Field label={`Cameras (max ${plan.maxCameras})`}>
                    <select value={Math.min(cameraCount, plan.maxCameras)} onChange={e => setCameraCount(Number(e.target.value))} style={{ ...inputStyle, cursor: 'pointer' }}>
                      {cameraOptions.map(c => (
                        <option key={c} value={c}>{c} cameras</option>
                      ))}
                    </select>
                  </Field>
                  <Field label={`Access (${plan.accessPanelsLabel})`}>
                    <select value={accessSystem} onChange={e => setAccessSystem(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                      <option>Paxton Net2</option>
                      <option>HID</option>
                      <option>Honeywell</option>
                      <option>Generic Wiegand</option>
                    </select>
                  </Field>
                </div>
                <Field label="Edge Node Hardware">
                  <select value={edgeHardware} onChange={e => setEdgeHardware(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                    <option>NVIDIA Jetson Orin Nano Super</option>
                    <option>Raspberry Pi 5 + AI HAT+</option>
                    <option>Existing On-Site Server</option>
                  </select>
                </Field>
                {formError && (
                  <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', borderRadius: 8, padding: '10px 12px', fontSize: 12, marginTop: 6 }}>
                    {formError}
                  </div>
                )}
                <WizFooter onBack={() => { setFormError(''); setStep(1); }} onNext={next} nextLabel="Next: Confirm →" />
              </>
            )}

            {step === 3 && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Confirm &amp; Create Isolated Site</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 20 }}>Data will be initialised fresh at Day 0 with zero shared state.</div>
                <div style={{ background: 'var(--surface2)', borderRadius: 10, padding: 16, marginBottom: 16 }}>
                  {[
                    ['Plan Tier', `${plan.name} (${plan.priceLabel})`],
                    ['Site Name', name],
                    ['Type', type],
                    ['Location', city + (address ? `, ${address}` : '')],
                    ['Operating Hours', operatingHours],
                    ['Contact', contact ? `${contact}${contactEmail ? ` (${contactEmail})` : ''}` : contactEmail || '—'],
                    ['Data Sources', Object.entries(sources).filter(([, v]) => v).map(([k]) => k.toUpperCase()).join(', ')],
                    ['Hardware Stack', `${sources.cctv ? `${cctvSystem} (${Math.min(cameraCount, plan.maxCameras)} cams)` : 'No CCTV'} · ${accessSystem} · ${edgeHardware}`],
                  ].map(([k, v]) => (
                    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                      <span style={{ color: 'var(--muted)' }}>{k}</span>
                      <span style={{ fontWeight: 600, textAlign: 'right' }}>{v}</span>
                    </div>
                  ))}
                </div>
                <div style={{ background: 'rgba(34,197,94,0.07)', border: '1px solid rgba(34,197,94,0.25)', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: 'var(--muted)' }}>
                  ✓ Site starts clean in <strong>Day-0 Learning Mode</strong> (0 events, 0 incidents).
                </div>
                <WizFooter onBack={() => setStep(2)} onNext={create} nextLabel="✓ Create Site & Open Dashboard" nextGreen />
              </>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
