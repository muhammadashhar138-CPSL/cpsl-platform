import {
  ActivityBar,
  ChainEvent,
  DeviceClockProfile,
  Domain,
  Incident,
  Site,
  SiteCamera,
  SiteMonitoringData,
} from './types';

/** Deterministic PRNG seeded by string so each site gets its own unique devices/IPs/offsets */
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr: string) {
  let a = hashString(seedStr) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fakeSha256(seedStr: string): string {
  const r = createRng(seedStr);
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 64; i++) {
    out += hex[Math.floor(r() * 16)];
  }
  return out;
}

const cameraCatalog: Record<Site['type'], { zone: string; label: string }[]> = {
  warehouse: [
    { zone: 'Zone A', label: 'Main Entrance' },
    { zone: 'Zone B', label: 'Loading Door 2' },
    { zone: 'Zone C', label: 'Staff Entry' },
    { zone: 'Zone D', label: 'Server Room' },
    { zone: 'Zone A', label: 'Racking Aisle 1' },
    { zone: 'Zone B', label: 'Racking Aisle 3' },
    { zone: 'Zone E', label: 'Yard Gate' },
    { zone: 'Zone F', label: 'Perimeter North' },
    { zone: 'Zone F', label: 'Dispatch Bay' },
    { zone: 'Zone G', label: 'Office Corridor' },
  ],
  workshop: [
    { zone: 'Bay 1', label: 'Hydraulic Lift HL-1' },
    { zone: 'Bay 2', label: 'MOT Test Lane' },
    { zone: 'Bay 3', label: 'Diagnostic Terminal' },
    { zone: 'Rear', label: 'Rear Roller Shutter' },
    { zone: 'Store', label: 'Parts & Tool Store' },
    { zone: 'Front', label: 'Customer Reception' },
    { zone: 'Yard', label: 'Compound Gate' },
    { zone: 'Office', label: 'Workshop Office' },
  ],
  logistics: [
    { zone: 'Dock A', label: 'HGV Inbound Dock' },
    { zone: 'Dock B', label: 'Outbound Dispatch' },
    { zone: 'Cold', label: 'Cold Storage Entry' },
    { zone: 'Yard', label: 'ANPR Weighbridge' },
    { zone: 'Zone C', label: 'Cross-Dock Sorting' },
    { zone: 'Office', label: 'Traffic Control Room' },
    { zone: 'Perim', label: 'Fuel & Fleet Bay' },
    { zone: 'Gate', label: 'Security Gatehouse' },
  ],
  supply: [
    { zone: 'Line 1', label: 'Assembly & CNC Bay' },
    { zone: 'Line 2', label: 'Packaging Conveyor' },
    { zone: 'Goods', label: 'Goods-In Shutter' },
    { zone: 'Store', label: 'Raw Materials Store' },
    { zone: 'IT', label: 'Server & Switch Closet' },
    { zone: 'Staff', label: 'Shift Clock-In Door' },
    { zone: 'Yard', label: 'Dispatch Apron' },
    { zone: 'Office', label: 'QA & Compliance Lab' },
  ],
};

export function getSiteSubnet(site: Site): number {
  const r = createRng(site.id + site.city);
  return 10 + Math.floor(r() * 190); // 192.168.<10..199>.x
}

export function buildSiteCameras(site: Site): SiteCamera[] {
  if (!site.sources.cctv) return [];
  const r = createRng(site.id + ':cams');
  const pool = cameraCatalog[site.type] || cameraCatalog.warehouse;
  const count = Math.min(pool.length, Math.max(4, site.cameraCount || (site.baselineDay ? 8 : 6)));
  return pool.slice(0, count).map((c, idx) => ({
    id: `CAM-${String(idx + 1).padStart(2, '0')}`,
    zone: c.zone,
    label: c.label,
    baseStatus: r() < 0.3 ? 'motion' : 'clear',
  }));
}

export function buildClockProfiles(site: Site, isCalibrated: boolean): DeviceClockProfile[] {
  const r = createRng(site.id + ':clocks');
  const profiles: DeviceClockProfile[] = [];

  if (site.sources.cctv) {
    const mins = 1 + Math.floor(r() * 4);
    const secs = 5 + Math.floor(r() * 50);
    const dir = r() > 0.25 ? 'fast' : 'slow';
    profiles.push({
      id: `${site.id}-dvr`,
      domain: 'cctv',
      name: 'NVR / DVR Recorder',
      vendor: site.cctvSystem || 'Hikvision',
      offsetLabel: `${dir === 'fast' ? '+' : '-'}${mins}m ${secs}s ${dir}`,
      uncertaintyLabel: isCalibrated ? `±${2 + Math.floor(r() * 4)}s` : 'Unreconciled',
      anchorsCollected: isCalibrated ? 18 + Math.floor(r() * 25) : 0,
      reconciled: isCalibrated,
    });
  }

  if (site.sources.access) {
    const secs = 12 + Math.floor(r() * 48);
    const dir = r() > 0.5 ? 'slow' : 'fast';
    profiles.push({
      id: `${site.id}-acc`,
      domain: 'access',
      name: 'Door Access Panel',
      vendor: site.accessSystem || 'Paxton Net2',
      offsetLabel: `${dir === 'fast' ? '+' : '-'}${secs}s ${dir}`,
      uncertaintyLabel: isCalibrated ? `±${1 + Math.floor(r() * 3)}s` : 'Unreconciled',
      anchorsCollected: isCalibrated ? 14 + Math.floor(r() * 20) : 0,
      reconciled: isCalibrated,
    });
  }

  if (site.sources.machine) {
    const mins = Math.floor(r() * 2);
    const secs = 10 + Math.floor(r() * 45);
    profiles.push({
      id: `${site.id}-plc`,
      domain: 'machine',
      name: site.type === 'workshop' ? 'Diagnostic & Lift Bus' : 'Equipment / PLC Controller',
      vendor: site.type === 'workshop' ? 'OBD / Lift Telemetry' : 'Modbus / PLC Log',
      offsetLabel: mins > 0 ? `+${mins}m ${secs}s fast` : `+${secs}s fast`,
      uncertaintyLabel: isCalibrated ? `±${3 + Math.floor(r() * 5)}s` : 'Unreconciled',
      anchorsCollected: isCalibrated ? 9 + Math.floor(r() * 14) : 0,
      reconciled: isCalibrated,
    });
  }

  if (site.sources.network) {
    profiles.push({
      id: `${site.id}-net`,
      domain: 'network',
      name: 'Port-Mirrored Switch / Router',
      vendor: 'NTP Reference',
      offsetLabel: '±0.4s (NTP synced)',
      uncertaintyLabel: '±0.5s',
      anchorsCollected: isCalibrated ? 30 + Math.floor(r() * 20) : 1,
      reconciled: true,
    });
  }

  return profiles;
}

export function buildActivityBars(site: Site, isCalibrated: boolean): ActivityBar[] {
  const r = createRng(site.id + ':bars');
  const hoursRange = site.operatingHours || '07:00–19:00';
  const startHr = hoursRange === '24/7' ? 0 : parseInt(hoursRange.slice(0, 2), 10) || 7;
  const endHr = hoursRange === '24/7' ? 23 : parseInt(hoursRange.slice(6, 8), 10) || 19;

  return Array.from({ length: 24 }, (_, hour) => {
    if (!isCalibrated) {
      // Brand-new site: minimal baseline data so it doesn't look pre-baked
      const inShift = hour >= startHr && hour <= endHr;
      return {
        hour,
        normal: inShift ? Math.floor(r() * 12 + 4) : Math.floor(r() * 4 + 2),
        anomaly: 0,
      };
    }
    const inShift = hour >= startHr && hour <= endHr;
    const base = inShift ? 45 + Math.floor(r() * 40) : 6 + Math.floor(r() * 14);
    const anomaly = !inShift && r() < 0.14 ? 14 + Math.floor(r() * 22) : 0;
    return { hour, normal: base, anomaly };
  });
}

export function getSiteNormalEvent(site: Site, domain: Domain, cameras: SiteCamera[]): string {
  const subnet = getSiteSubnet(site);
  const cam = cameras.length > 0 ? cameras[Math.floor(Math.random() * cameras.length)] : null;
  const siteTag = site.city || 'Site';

  const templates: Record<Site['type'], Record<Domain, string[]>> = {
    warehouse: {
      cctv: [
        `Motion cleared — ${cam ? `${cam.id} (${cam.label})` : 'Zone A Racking'}`,
        `Staff movement logged — Loading Bay (${siteTag})`,
        `Perimeter clear — ${cam ? cam.zone : 'Zone E'}`,
        `Forklift route nominal — ${cam ? cam.label : 'Aisle 1'}`,
      ],
      access: [
        `Badge token #B-${subnet}42 — Main Entry (authorised)`,
        `Door state closed — Loading Door 2`,
        `Shift exit logged — Staff Corridor`,
        `Visitor pass verified — Reception`,
      ],
      machine: [
        `Forklift charger #FC-${subnet % 10} — nominal draw`,
        `Conveyor line — steady state`,
        `Pallet wrapper cycle complete`,
        `Bay temperature 17.8°C — nominal`,
      ],
      network: [
        `WMS heartbeat — 192.168.${subnet}.14 (OK)`,
        `NVR telemetry sync — 192.168.${subnet}.20`,
        `DHCP lease renewed — known MAC`,
        `Port-mirror flow normal — 0 alerts`,
      ],
    },
    workshop: {
      cctv: [
        `Technician activity — ${cam ? `${cam.id} (${cam.label})` : 'Bay 1 Lift'}`,
        `Reception zone nominal — ${siteTag}`,
        `MOT lane clear — ${cam ? cam.label : 'Bay 2'}`,
        `Rear shutter closed — no motion`,
      ],
      access: [
        `Badge token #T-${subnet}08 — Workshop Entry`,
        `Parts store door secured`,
        `Authorised key-cabinet access`,
        `Office corridor entry — day shift`,
      ],
      machine: [
        `Hydraulic lift HL-1 — pressure OK`,
        `Diagnostic rig — idle standby`,
        `Brake tester calibration nominal`,
        `Compressor load normal`,
      ],
      network: [
        `Diagnostic PC — 192.168.${subnet}.31 synced`,
        `Workshop switch heartbeat — OK`,
        `Manufacturer portal — TLS session normal`,
        `NVR keepalive — 192.168.${subnet}.22`,
      ],
    },
    logistics: {
      cctv: [
        `HGV arrival logged — ${cam ? `${cam.id} (${cam.label})` : 'Dock A'}`,
        `Outbound seal verified — ${cam ? cam.zone : 'Dock B'}`,
        `Cold store perimeter clear`,
        `Weighbridge lane empty`,
      ],
      access: [
        `Driver token #D-${subnet}19 — Gatehouse`,
        `Cold store compliance badge scan`,
        `Dispatch office entry — authorised`,
        `Yard gate closed after departure`,
      ],
      machine: [
        `Reach truck RT-3 — charging bay OK`,
        `Dock leveller DL-1 — stowed`,
        `Cold unit telemetry — 2.1°C nominal`,
        `Sorter conveyor — nominal throughput`,
      ],
      network: [
        `Manifest server — 192.168.${subnet}.10 OK`,
        `Barcode gateway — 11ms latency`,
        `Gate ANPR heartbeat — normal`,
        `Switch mirror — 0 rogue MACs`,
      ],
    },
    supply: {
      cctv: [
        `Production floor nominal — ${cam ? `${cam.id} (${cam.label})` : 'Line 1'}`,
        `Goods-in apron clear (${siteTag})`,
        `Packaging zone occupied — shift active`,
        `Server closet corridor clear`,
      ],
      access: [
        `Operator token #S-${subnet}31 — Shift Entry`,
        `QA lab door access — authorised`,
        `Goods-in shutter locked`,
        `Server closet closed`,
      ],
      machine: [
        `CNC / Line 1 — cycle nominal`,
        `Packaging line — steady output`,
        `Forklift #2 — active in Goods-In`,
        `Chiller monitor — nominal`,
      ],
      network: [
        `ERP sync — 192.168.${subnet}.18 normal`,
        `PLC gateway — 192.168.${subnet}.40 OK`,
        `Switch port telemetry — clean`,
        `Backup heartbeat — verified`,
      ],
    },
  };

  const list = templates[site.type]?.[domain] || templates.warehouse[domain];
  return list[Math.floor(Math.random() * list.length)];
}

export function createInitialSiteData(site: Site): SiteMonitoringData {
  const isCalibrated = (site.baselineDay ?? 0) >= 7;
  const r = createRng(site.id + ':init');
  const cameras = buildSiteCameras(site);
  const clockProfiles = buildClockProfiles(site, isCalibrated);
  const activityBars = buildActivityBars(site, isCalibrated);
  const enabledCount = Object.values(site.sources).filter(Boolean).length;

  return {
    feeds: { cctv: [], access: [], machine: [], network: [] },
    counts: { cctv: 0, access: 0, machine: 0, network: 0 },
    totalEvents: 0,
    latency: 0,
    cpuUsage: 0,
    threatScore: null,
    confidence: 0,
    chainLatency: 0,
    chainEvents: [],
    alertActive: false,
    alertTitle: '',
    narText: '',
    narActive: false,
    narReady: false,
    incidentQueue: [],
    timeline: [],
    siteRisk: 'Low',
    activeScenario: null,
    cameras,
    clockProfiles,
    activityBars,
    baselineProgress: isCalibrated ? 100 : 0,
    baselineDays: isCalibrated ? (site.baselineDay || 14) : 0,
    siteReadiness: isCalibrated ? Math.min(98, 60 + enabledCount * 9) : Math.max(15, enabledCount * 10),
    avgDailyEvents: isCalibrated ? 420 + Math.floor(r() * 880) : 0,
    uptime: isCalibrated ? `${2 + Math.floor(r() * 12)}d ${Math.floor(r() * 23)}h` : '0h 00m',
  };
}

/** Build site-specific scenarios respecting site.type AND enabled site.sources */
export function buildSiteScenarios(site: Site, data?: SiteMonitoringData): Incident[] {
  const subnet = getSiteSubnet(site);
  const r = createRng(site.id + ':' + Date.now().toString().slice(-4));
  const ts = `${Date.now().toString(36).slice(-4).toUpperCase()}${Math.random().toString(36).slice(2, 4).toUpperCase()}`;
  const cams = data?.cameras || buildSiteCameras(site);
  const camPrimary = cams[1]?.id || cams[0]?.id || 'CAM-02';
  const camGap = cams[2]?.id || 'CAM-05';
  const dvrClock = data?.clockProfiles.find(c => c.domain === 'cctv')?.offsetLabel || '+3m 41s fast';
  const accClock = data?.clockProfiles.find(c => c.domain === 'access')?.offsetLabel || '-47s slow';

  const makeHash = (tag: string) => fakeSha256(site.id + ts + tag);
  const makeMerkle = (tag: string) => 'MRK-' + fakeSha256(site.id + tag + ts).slice(0, 12).toUpperCase();

  const evBase = 1100 + Math.floor(r() * 800);

  // Scenario 1: Primary mixed physical + cyber sequence tailored to site.type and site.sources
  const s1Chain: ChainEvent[] = [];
  const s1Missing: Domain[] = [];

  if (site.sources.cctv) {
    const camLabel =
      site.type === 'workshop'
        ? `Motion at Rear Shutter (${camPrimary})`
        : site.type === 'supply'
        ? `Out-of-hours motion at Goods-In Shutter (${camPrimary})`
        : site.type === 'logistics'
        ? `Unscheduled gate motion at HGV Dock A (${camPrimary})`
        : `Out-of-hours motion at Loading Door 2 (${camPrimary})`;
    s1Chain.push({
      domain: 'cctv',
      label: camLabel,
      detail: `${site.city || 'Site'} · Reconciled 02:14:11\nClock corrected (${dvrClock})`,
      conf: 92,
      evidenceTag: 'O',
      evidenceId: `E-${evBase}`,
      clockNote: `DVR corrected (${dvrClock})`,
    });
  } else {
    s1Missing.push('cctv');
  }

  if (site.sources.access) {
    s1Chain.push({
      domain: 'access',
      label:
        site.type === 'workshop'
          ? 'Rear door forced / unbadged entry'
          : site.type === 'supply'
          ? 'Goods-In / Server Closet badge override'
          : site.type === 'logistics'
          ? 'Driver gatehouse forced / out-of-hours entry'
          : 'Out-of-hours badge / door forced alarm',
      detail: `Token #${subnet}09 · Reconciled 02:14:12\nPanel corrected (${accClock})`,
      conf: 95,
      evidenceTag: 'O',
      evidenceId: `E-${evBase + 1}`,
      clockNote: `Panel corrected (${accClock})`,
    });
  } else {
    s1Missing.push('access');
  }

  // Inferred gap step recorded in Gap Ledger
  s1Chain.push({
    domain: site.sources.cctv ? 'cctv' : 'access',
    label:
      site.type === 'workshop'
        ? 'Inferred movement: Rear Shutter → Diagnostic Bay'
        : site.type === 'supply'
        ? `Inferred movement: Goods-In → ${camGap} Production Line`
        : site.type === 'logistics'
        ? `Inferred movement: HGV Dock A → ${camGap} Cold Store`
        : `Inferred path: Loading Door 2 → ${camGap} blind zone`,
    detail: `${camGap} offline/occluded 02:16–02:18\nGap Ledger HMM probability: 0.89`,
    conf: 89,
    evidenceTag: 'I',
    evidenceId: `E-${evBase + 2}..${evBase + 6}`,
    clockNote: 'Gap Ledger estimate',
  });

  if (site.sources.machine) {
    s1Chain.push({
      domain: 'machine',
      label:
        site.type === 'workshop'
          ? 'Diagnostic controller unscheduled login'
          : site.type === 'supply'
          ? 'CNC / Packaging Line unscheduled halt'
          : site.type === 'logistics'
          ? 'Cold Storage unit override / reach truck start'
          : 'Conveyor / Forklift unscheduled activation',
      detail:
        site.type === 'workshop'
          ? 'Diagnostic Rig #1 · 02:17:45\nOutside shift window'
          : site.type === 'supply'
          ? 'CNC Line 1 · 02:17:45\nNo shift scheduled'
          : site.type === 'logistics'
          ? 'Cold Unit #2 · 02:17:45\nUnplanned telemetry spike'
          : 'PLC Bay 2 · 02:17:45\nNo maintenance ticket',
      conf: 94,
      evidenceTag: 'O',
      evidenceId: `E-${evBase + 7}`,
      clockNote: 'PLC timestamp aligned',
    });
  } else {
    s1Missing.push('machine');
  }

  if (site.sources.network) {
    s1Chain.push({
      domain: 'network',
      label:
        site.type === 'workshop'
          ? 'Unknown laptop on Diagnostic VLAN'
          : site.type === 'supply'
          ? 'Unauthorised host probing ERP / QA Server'
          : site.type === 'logistics'
          ? 'Rogue MAC probing Manifest / ANPR Server'
          : 'Unrecognised MAC joins Operations VLAN',
      detail: `192.168.${subnet}.184 → Local Server\n02:18:30 · Port probe (847 pkts)`,
      conf: 96,
      evidenceTag: 'O',
      evidenceId: `E-${evBase + 8}`,
      clockNote: 'Router NTP (±0.5s)',
    });
  } else {
    s1Missing.push('network');
  }

  const s1GapNote = s1Missing.length > 0
    ? `Source(s) not configured on this site (${s1Missing.join(', ').toUpperCase()}) + 1 transitional blind-spot gap logged in Gap Ledger.`
    : `1 transitional gap (${camGap} offline 02:16–02:18) recorded in Gap Ledger and inferred over zone map.`;

  const s1Narrative = site.type === 'workshop'
    ? `At <strong>02:14:11</strong> (reconciled time), <strong>${site.name}</strong> recorded an out-of-hours physical entry at the Rear Shutter <code>[O; E-${evBase}]</code>${site.sources.access ? ` matched within 1 second by a forced-entry/unbadged door event <code>[O; E-${evBase + 1}]</code>` : ''}.<div class="hbox"><strong>Gap Ledger:</strong> Coverage across the central bay was interrupted between 02:16 and 02:18. Based on zone topology, the subject most likely moved from the Rear Shutter to the Diagnostic Bay <code>[I, 0.89; E-${evBase + 2}..${evBase + 6}]</code>.</div>${site.sources.machine ? `At <strong>02:17:45</strong>, the diagnostic controller logged an unscheduled session <code>[O; E-${evBase + 7}]</code>. ` : ''}${site.sources.network ? `At <strong>02:18:30</strong>, an unknown MAC address joined <code>192.168.${subnet}.184</code> and probed internal ports <code>[O; E-${evBase + 8}]</code>.` : ''}`
    : `At <strong>02:14:11</strong> (reconciled time), <strong>${site.name}</strong> detected after-hours activity near Loading Door 2 <code>[O; E-${evBase}]</code>${site.sources.access ? ` corroborated by an unauthorised door credential event after clock offset correction (${accClock}) <code>[O; E-${evBase + 1}]</code>` : ''}.<div class="hbox"><strong>Gap Ledger:</strong> ${camGap} was offline/occluded from 02:16 to 02:18. The evidence graph infers movement through the internal aisle with calibrated probability 0.89 <code>[I, 0.89; E-${evBase + 2}..${evBase + 6}]</code>.</div>${site.sources.machine ? `At <strong>02:17:45</strong>, equipment telemetry logged an unscheduled activation <code>[O; E-${evBase + 7}]</code>. ` : ''}${site.sources.network ? `At <strong>02:18:30</strong>, switch flow telemetry flagged an unrecognised device at <code>192.168.${subnet}.184</code> probing the site server <code>[O; E-${evBase + 8}]</code>.` : ''}`;

  const s1: Incident = {
    id: 'SC-' + ts,
    severity: 'critical',
    title:
      site.type === 'workshop'
        ? `After-Hours Bay Intrusion + ${site.sources.network ? 'Unknown Device on Diagnostic VLAN' : 'Equipment Tampering'}`
        : site.type === 'supply'
        ? `Goods-In Intrusion + ${site.sources.network ? 'ERP / QA Server Probe' : 'Production Line Halt'}`
        : site.type === 'logistics'
        ? `Dock Gate Intrusion + ${site.sources.network ? 'Manifest VLAN Anomaly' : 'Cold Storage Override'}`
        : `After-Hours Access Anomaly + ${site.sources.network ? 'Unrecognised Device on Operations VLAN' : 'Unscheduled Equipment Event'}`,
    threatScore: String(78 + Math.min(14, s1Chain.length * 3)),
    confidence: Math.max(68, 92 - s1Missing.length * 6),
    latency: 290 + Math.floor(r() * 140),
    gapsFilled: 1 + s1Missing.length,
    classification: site.sources.network ? 'Cross-Domain Physical → Cyber Intrusion' : 'Physical Access & Equipment Anomaly',
    siteId: site.id,
    siteName: site.name,
    siteType: site.type,
    time: new Date().toLocaleString(),
    chain: s1Chain,
    narrative: s1Narrative,
    response: [
      `Verify physical perimeter and ${site.type === 'workshop' ? 'Rear Shutter / Diagnostic Bay' : 'Loading Door 2'} at ${site.name}`,
      site.sources.access ? 'Suspend/verify badge token used at 02:14 and check key-holder log' : 'Check shift roster and manual key log for 02:14',
      site.sources.network ? `Isolate unknown device IP 192.168.${subnet}.184 on port-mirrored switch` : 'Inspect local workstation/controller logs for recent USB or LAN connections',
      site.sources.machine ? 'Inspect affected equipment before resuming operations' : 'Perform visual check of bay machinery',
      `Export Sealed Evidence Pack (Merkle root verified) for insurer/incident record`,
    ],
    merkleRoot: makeMerkle('s1'),
    sha256Digest: makeHash('s1'),
    gapNote: s1GapNote,
    mitreTags: site.sources.network ? ['T1200 Hardware Additions', 'T1046 Network Service Discovery'] : ['Physical Intrusion'],
  };

  // Scenario 2: Tailgating / Day-shift policy violation tailored to site
  const s2Chain: ChainEvent[] = [];
  if (site.sources.cctv) {
    s2Chain.push({
      domain: 'cctv',
      label: `Tailgating / dual-entry motion (${cams[0]?.id || 'CAM-01'})`,
      detail: `${cams[0]?.label || 'Main Entry'} · 14:12:04\n2 persons detected on 1 scan`,
      conf: 84,
      evidenceTag: 'O',
      evidenceId: `E-${evBase + 20}`,
      clockNote: `DVR corrected (${dvrClock})`,
    });
  }
  if (site.sources.access) {
    s2Chain.push({
      domain: 'access',
      label: 'Single badge scan for dual entry',
      detail: `Token #${subnet}17 · 14:12:05\nNo second credential presented`,
      conf: 88,
      evidenceTag: 'O',
      evidenceId: `E-${evBase + 21}`,
      clockNote: `Panel corrected (${accClock})`,
    });
  }
  if (site.sources.machine) {
    s2Chain.push({
      domain: 'machine',
      label: site.type === 'workshop' ? 'Key-programming / lift activated without ticket' : 'Forklift / bay equipment started without key log',
      detail: `${site.type === 'workshop' ? 'Diagnostic Bay 2' : 'Bay Equipment'} · 14:16:30`,
      conf: 79,
      evidenceTag: 'I',
      evidenceId: `E-${evBase + 22}`,
      clockNote: 'Inferred operator link',
    });
  }
  if (s2Chain.length === 0) {
    s2Chain.push({
      domain: 'network',
      label: 'Unusual workstation login outside assigned shift',
      detail: `192.168.${subnet}.52 · 14:16:30`,
      conf: 76,
      evidenceTag: 'O',
      evidenceId: `E-${evBase + 22}`,
      clockNote: 'NTP aligned',
    });
  }

  const s2: Incident = {
    id: 'SC-' + ts + 'B',
    severity: 'high',
    title: site.type === 'workshop'
      ? 'Unaccompanied Entry + Unlogged Diagnostic Bay Use'
      : 'Tailgating Entry + Unauthorised Equipment Use',
    threatScore: '71',
    confidence: 82,
    latency: 245 + Math.floor(r() * 90),
    gapsFilled: 1,
    classification: 'Physical Access Policy Violation',
    siteId: site.id,
    siteName: site.name,
    siteType: site.type,
    time: new Date().toLocaleString(),
    chain: s2Chain,
    narrative: `At <strong>14:12:04</strong> (reconciled time), <strong>${site.name}</strong> observed an unaccompanied/tailgated entry pattern <code>[O; E-${evBase + 20}]</code>.<div class="hbox">Four minutes later at <strong>14:16:30</strong>, equipment activity was recorded without a matching operator assignment <code>[I, 0.79; E-${evBase + 22}]</code>.</div><strong>Assessment:</strong> Cross-domain correlation links the unbadged second entrant to the unlogged equipment session.`,
    response: [
      `Review local NVR clip around 14:12 at ${site.name} (footage stays on site)`,
      `Speak with badge holder #${subnet}17 who scanned at 14:12`,
      'Verify equipment / bay condition and job ticket',
      'Rate narrative Useful or Noise to calibrate site baseline',
    ],
    merkleRoot: makeMerkle('s2'),
    sha256Digest: makeHash('s2'),
    gapNote: 'Second individual identity not captured on badge reader; inferred via temporal proximity.',
    mitreTags: ['Physical Tailgating'],
  };

  return [s1, s2];
}
