'use client';

import { useStore } from '@/lib/store';
import AppLayout from '../AppLayout';
import { Domain } from '@/lib/types';
import { createInitialSiteData } from '@/lib/siteEngine';
import { getPlanConfig } from '@/lib/plans';

const domConfig: {
  key: Domain;
  label: string;
  icon: string;
  color: string;
  desc: string;
  collected: string;
  neverCollected: string;
  systems: string[];
}[] = [
  {
    key: 'cctv',
    label: 'CCTV Metadata',
    icon: '📷',
    color: '#1a7fe8',
    desc: 'Motion events, zone occupancy, camera online/offline state, and timestamps via RTSP/ONVIF.',
    collected: 'Motion & zone metadata, camera ID, timestamps, online/offline state',
    neverCollected: 'Video or still images never leave the site',
    systems: ['Hikvision', 'Dahua', 'Axis', 'Generic ONVIF'],
  },
  {
    key: 'access',
    label: 'Access Control',
    icon: '🔑',
    color: '#22c55e',
    desc: 'Tokenised badge scan events, door forced/held alarms, and out-of-hours access via Wiegand/OSDP or logs.',
    collected: 'Tokenised badge ID, door ID, open/close/forced events, timestamps',
    neverCollected: 'Staff names, photographs, or HR records are never collected',
    systems: ['Paxton Net2', 'HID', 'Honeywell', 'Generic Wiegand'],
  },
  {
    key: 'machine',
    label: 'Machine Telemetry',
    icon: '⚙️',
    color: '#f59e0b',
    desc: 'Start, stop, fault, charger-draw, and controller login events from PLCs or diagnostic bays.',
    collected: 'Start, stop, fault, power-draw drop, and controller login events',
    neverCollected: 'Production recipes, customer vehicle data, or output figures',
    systems: ['Siemens S7', 'Modbus/TCP', 'Diagnostic Rig', 'Charger Telemetry'],
  },
  {
    key: 'network',
    label: 'Network Telemetry',
    icon: '🌐',
    color: '#ef4444',
    desc: 'Port-mirrored flow records, DHCP join/leave events, and syslog anomalies.',
    collected: 'Flow records, MAC/IP join & leave events, syslog alerts',
    neverCollected: 'Packet payloads or browsing content are never inspected or stored',
    systems: ['Port-Mirrored Switch', 'DHCP / Syslog', 'UniFi / DrayTek', 'Meraki / FortiGate'],
  },
];

export default function DataSourcesScreen() {
  const { state } = useStore();
  const site = state.activeSite;
  const plan = getPlanConfig(state.settings.subscriptionLevel);
  const siteData = site ? state.siteDataById[site.id] || createInitialSiteData(site) : null;
  const enabledDomains = site ? (Object.values(site.sources).filter(Boolean).length) : 4;

  return (
    <AppLayout active="dataSources">
      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Data Sources &amp; Collection Boundaries</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              {site ? `Configured for: ${site.name} (${site.edgeHardware || 'Edge Node'})` : 'Select a site to inspect configured data sources'} · {enabledDomains}/4 active domains
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '5px 10px', borderRadius: 8, background: 'rgba(26,127,232,0.12)', border: '1px solid rgba(26,127,232,0.3)', color: 'var(--accent)' }}>
              {plan.name}: up to {plan.maxCameras} cams · {plan.accessPanelsLabel}
            </span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '5px 10px', borderRadius: 8, background: plan.hasApiAccess ? 'rgba(34,197,94,0.12)' : 'var(--surface2)', border: '1px solid var(--border)', color: plan.hasApiAccess ? 'var(--ok)' : 'var(--muted)' }}>
              {plan.hasApiAccess ? '✓ API & Webhooks' : 'API: Multi-site Plan'}
            </span>
          </div>
        </div>

        <div style={{ background: 'rgba(26,127,232,0.06)', border: '1px solid rgba(26,127,232,0.2)', borderRadius: 10, padding: '12px 16px', marginBottom: 24, display: 'flex', gap: 12 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14, color: '#fff', flexShrink: 0 }}>A</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 3 }}>Stage A — Brownfield Ingest &amp; Capture-Time Integrity Seal</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>
              CPSL connects alongside existing site equipment without replacing cameras, doors, or PLCs. Every ingested event is SHA-256 hashed at capture and rolled into an hourly signed Merkle tree, while raw video and packet payloads remain on premises.
            </div>
          </div>
        </div>

        <div className="cpsl-grid-2">
          {domConfig.map(d => {
            const isEnabled = site ? site.sources[d.key] : true;
            const clock = siteData?.clockProfiles.find(c => c.domain === d.key);
            const count = siteData?.counts[d.key] ?? 0;
            const coverageLabel = isEnabled ? 'Coverage: Online · 100% (0m offline)' : 'Coverage: Offline · Gap logged in Gap Ledger';

            return (
              <div key={d.key} style={{ background: 'var(--surface)', border: `1px solid ${isEnabled ? `${d.color}40` : 'var(--border)'}`, borderRadius: 12, padding: 20, opacity: isEnabled ? 1 : 0.6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: `${d.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>{d.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{d.label}</div>
                    <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>
                      <span style={{ color: isEnabled ? 'var(--ok)' : 'var(--muted)', fontWeight: 600 }}>
                        ● {isEnabled ? `Active (${count} events)` : 'Not configured on this site'}
                      </span>
                      {clock ? ` · Clock: ${clock.offsetLabel}` : ''}
                    </div>
                    <div style={{ fontSize: 10, color: isEnabled ? 'var(--ok)' : 'var(--warn)', fontWeight: 600, marginTop: 3 }}>
                      {coverageLabel}
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 12 }}>{d.desc}</p>

                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>Compatible Hardware</div>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {d.systems.map(s => (
                      <span key={s} style={{ fontSize: 10, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 5, padding: '2px 7px', color: 'var(--muted2)' }}>{s}</span>
                    ))}
                  </div>
                </div>

                <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', fontSize: 11, lineHeight: 1.55 }}>
                  <div><strong style={{ color: 'var(--ok)' }}>Collected:</strong> <span style={{ color: 'var(--muted2)' }}>{d.collected}</span></div>
                  <div style={{ marginTop: 4 }}><strong style={{ color: 'var(--danger)' }}>Never collected:</strong> <span style={{ color: 'var(--muted)' }}>{d.neverCollected}</span></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
