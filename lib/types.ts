export type SiteType = 'warehouse' | 'workshop' | 'logistics' | 'supply';
export type Severity = 'critical' | 'high' | 'medium';
export type Domain = 'cctv' | 'access' | 'machine' | 'network';

export interface SiteCamera {
  id: string;
  zone: string;
  label: string;
  baseStatus: 'clear' | 'motion';
}

export interface DeviceClockProfile {
  id: string;
  domain: Domain;
  name: string;
  vendor: string;
  offsetLabel: string;
  uncertaintyLabel: string;
  anchorsCollected: number;
  reconciled: boolean;
}

export interface Site {
  id: string;
  name: string;
  type: SiteType;
  city: string;
  address: string;
  contact: string;
  contactEmail: string;
  sources: Record<Domain, boolean>;
  monitoring: boolean;
  created: string;
  cctvSystem?: string;
  accessSystem?: string;
  edgeHardware?: string;
  operatingHours?: string;
  cameraCount?: number;
  baselineDay?: number; // 0 = brand new site in Learning Mode, 14 = calibrated pilot site
}

export interface ChainEvent {
  domain: Domain;
  label: string;
  detail: string;
  conf: number;
  evidenceTag?: 'O' | 'I';
  evidenceId?: string;
  clockNote?: string;
}

export interface Incident {
  id: string;
  severity: Severity;
  title: string;
  threatScore: string;
  confidence: number;
  latency: number;
  gapsFilled: number;
  classification: string;
  siteId?: string;
  siteName: string;
  siteType: SiteType;
  time: string;
  chain: ChainEvent[];
  narrative: string;
  response: string[];
  rating?: 'useful' | 'noise' | 'unsure';
  completedActions?: Record<number, string>;
  merkleRoot?: string;
  sha256Digest?: string;
  gapNote?: string;
  mitreTags?: string[];
}

export interface TimelineEntry {
  icon: string;
  color: string;
  ev: string;
  time: string;
}

export interface ChainTimelineEvent {
  domain: Domain;
  label: string;
  time: string;
  conf: number;
  evidenceTag?: 'O' | 'I';
  evidenceId?: string;
  clockNote?: string;
}

export interface SiteMonitoringData {
  feeds: Record<Domain, FeedItem[]>;
  counts: Record<Domain, number>;
  totalEvents: number;
  latency: number;
  cpuUsage: number;
  threatScore: number | null;
  confidence: number;
  chainLatency: number;
  chainEvents: ChainTimelineEvent[];
  alertActive: boolean;
  alertTitle: string;
  narText: string;
  narActive: boolean;
  narReady: boolean;
  incidentQueue: Incident[];
  timeline: TimelineEntry[];
  siteRisk: string;
  activeScenario: Incident | null;
  cameras: SiteCamera[];
  clockProfiles: DeviceClockProfile[];
  activityBars: ActivityBar[];
  baselineProgress: number; // 0..100
  baselineDays: number;     // 0..14
  siteReadiness: number;    // 0..100
  avgDailyEvents: number;
  uptime: string;
}

export interface FeedItem {
  id: string;
  icon: string;
  event: string;
  time: string;
  isAnom: boolean;
  domain: Domain;
}

export interface ActivityBar {
  hour: number;
  normal: number;
  anomaly: number;
}

export type Screen =
  | 'login'
  | 'multiSite'       // 1. Multi-Site overview (home after login)
  | 'addSite'         // 2. Add site wizard
  | 'dashboard'       // 3. Main monitoring dashboard
  | 'incidentQueue'   // 4. Incident queue full page
  | 'dataSources'     // 5. Data sources feeds
  | 'siteBaselines'   // 6. Site baselines
  | 'alertRules'      // 7. Alert rules config
  | 'reports'         // 8. Reports + downloads
  | 'teamRoles'       // 9. Team & roles
  | 'settings'        // 10. Settings
  | 'incidentDetail'  // 11. Full incident detail page
  | 'profile'         // 12. Profile
  | 'help'            // 13. Help
  | 'about';          // 14. About CPSL
