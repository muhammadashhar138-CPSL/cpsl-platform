'use client';

import { useEffect, useState } from 'react';
import { Site, SiteCamera } from '@/lib/types';

interface Props {
  site: Site;
  cameras: SiteCamera[];
  alertActive: boolean;
  monitoring: boolean;
}

export default function CameraGrid({ site, cameras, alertActive, monitoring }: Props) {
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 8));

  useEffect(() => {
    if (!monitoring) return;
    const t = setInterval(() => setTime(new Date().toTimeString().slice(0, 8)), 1000);
    return () => clearInterval(t);
  }, [monitoring]);

  if (!site.sources.cctv || cameras.length === 0) {
    return (
      <div style={{ background: '#0e1829', border: '1px solid #1c2d47', borderRadius: 10, padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0' }}>📹 CCTV Metadata — Not Configured</span>
          <span style={{ fontSize: 11, color: '#4a6080' }}>Source disabled for {site.name}</span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
          CCTV metadata ingestion is disabled on this site. Missing camera coverage is tracked explicitly in the Gap Ledger during incident reconstruction.
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: '#0e1829', border: '1px solid #1c2d47', borderRadius: 10, overflow: 'hidden', width: '100%' }}>
      {/* Header */}
      <div style={{ padding: '10px 14px', borderBottom: '1px solid #1c2d47', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0' }}>
          📹 CCTV Metadata Overview — {cameras.length} Cameras ({site.cctvSystem || 'ONVIF'})
        </span>
        <span style={{ fontSize: 11, color: monitoring ? '#22c55e' : '#4a6080' }}>
          {monitoring ? '● Live Metadata Only' : '○ Paused'} · {time}
        </span>
      </div>

      {/* Grid of site-specific camera boxes */}
      <div style={{ padding: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
        {cameras.map((cam, idx) => {
          const isAlert = alertActive && (idx === 1 || idx === 2);
          const isMotion = !isAlert && monitoring && cam.baseStatus === 'motion';

          const border = isAlert ? '2px solid #ef4444' : isMotion ? '2px solid #f59e0b' : '1px solid #1c2d47';
          const bg = isAlert ? '#2a0e0e' : isMotion ? '#2a1f0a' : '#0a1422';
          const tag = isAlert ? 'ALERT' : isMotion ? 'MOTION' : 'CLEAR';
          const tagBg = isAlert ? '#ef4444' : isMotion ? '#f59e0b' : '#22c55e';
          const tagFg = isMotion ? '#000' : '#fff';

          return (
            <div
              key={cam.id}
              style={{
                height: 104,
                borderRadius: 8,
                border,
                background: bg,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: 8,
                color: '#e2e8f0',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.85)' }}>{cam.zone}</span>
                <span style={{ fontSize: 9, fontWeight: 800, background: tagBg, color: tagFg, padding: '1px 6px', borderRadius: 4 }}>{tag}</span>
              </div>

              <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 800, letterSpacing: 0.5, color: 'rgba(255,255,255,0.9)' }}>
                {cam.id}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.65)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cam.label}</span>
                <span style={{ fontSize: 8, color: 'rgba(255,255,255,0.45)', fontFamily: 'monospace', flexShrink: 0 }}>{time}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
