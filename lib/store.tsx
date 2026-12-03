'use client';

import React, { createContext, useContext, useReducer, useEffect, useRef, useCallback } from 'react';
import {
  Site,
  Incident,
  Screen,
  Domain,
  FeedItem,
  SiteMonitoringData,
} from './types';
import { Settings } from './settingsTypes';
import {
  buildClockProfiles,
  buildActivityBars,
  buildSiteScenarios,
  createInitialSiteData,
  getSiteNormalEvent,
} from './siteEngine';
import { getPlanConfig, normalizePlanTier } from './plans';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  sites: string[];
  status: 'active' | 'invited';
}

export interface AlertRule {
  id: string;
  name: string;
  domains: Domain[];
  threshold: number;
  severity: 'critical' | 'high' | 'medium';
  enabled: boolean;
}

export interface MonitoringSession {
  isActive: boolean;
  startTime: string | null;
  elapsedSeconds: number;
  activeSiteId: string | null;
  pausedAt?: number;
}

export interface AppState {
  screen: Screen;
  sites: Site[];
  siteDataById: Record<string, SiteMonitoringData>;
  allIncidents: Incident[];
  activeSite: Site | null;
  selectedSiteIds: string[];
  user: { name: string; email: string } | null;
  modalIncident: Incident | null;
  detailIncident: Incident | null;
  team: TeamMember[];
  alertRules: AlertRule[];
  settings: Settings;
  evidencePacksExported: number;
  isAuthenticated: boolean;
  monitoring: MonitoringSession;
}

export type Action =
  | { type: 'SET_SCREEN'; screen: Screen }
  | { type: 'ADD_SITE'; site: Site; openImmediately?: boolean }
  | { type: 'DELETE_SITE'; id: string }
  | { type: 'UPDATE_SITE'; site: Site }
  | { type: 'ADD_INCIDENT'; siteId: string; incident: Incident }
  | { type: 'RATE_INCIDENT'; siteId: string; incidentId: string; rating: 'useful' | 'noise' | 'unsure' }
  | { type: 'TOGGLE_ACTION_DONE'; incidentId: string; stepIndex: number }
  | { type: 'SET_ACTIVE_SITE'; site: Site | null }
  | { type: 'SET_SELECTED_SITE_IDS'; siteIds: string[] }
  | { type: 'CLEAR_SELECTED_INCIDENTS'; siteIds: string[] }
  | { type: 'RECORD_EVIDENCE_PACK' }
  | { type: 'RESET_DEMO_STORAGE' }
  | { type: 'SET_USER'; user: { name: string; email: string } | null }
  | { type: 'SET_MODAL_INCIDENT'; incident: Incident | null }
  | { type: 'SET_DETAIL_INCIDENT'; incident: Incident | null }
  | { type: 'ADD_TEAM_MEMBER'; member: TeamMember }
  | { type: 'REMOVE_TEAM_MEMBER'; id: string }
  | { type: 'TOGGLE_RULE'; id: string }
  | { type: 'ADD_RULE'; rule: AlertRule }
  | { type: 'UPDATE_RULE'; rule: AlertRule }
  | { type: 'DELETE_RULE'; id: string }
  | {
      type: 'HYDRATE_STORAGE';
      sites: Site[];
      siteDataById: Record<string, SiteMonitoringData>;
      incidents: Incident[];
      settings: Settings;
      alertRules: AlertRule[];
      team: TeamMember[];
      monitoring: MonitoringSession;
      evidencePacksExported: number;
    }
  | { type: 'SET_SETTINGS'; settings: Settings }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<Settings> }
  | { type: 'SET_AUTHENTICATED'; isAuthenticated: boolean }
  | { type: 'START_MONITORING'; siteId: string }
  | { type: 'STOP_MONITORING' }
  | { type: 'PAUSE_MONITORING' }
  | { type: 'RESUME_MONITORING' }
  | { type: 'UPDATE_MONITORING_TIME'; elapsedSeconds: number }
  | { type: 'UPDATE_SITE_DATA'; siteId: string; data: Partial<SiteMonitoringData> }
  | { type: 'ADD_FEED_ITEM'; siteId: string; domain: Domain; item: FeedItem; latency?: number; cpuUsage?: number }
  | { type: 'FAST_FORWARD_BASELINE'; siteId: string }
  | { type: 'CLEAR_SITE_DATA'; siteId: string }
  | { type: 'LOGOUT' };

const domColors: Record<Domain, string> = {
  cctv: '#1a7fe8',
  access: '#22c55e',
  machine: '#f59e0b',
  network: '#ef4444',
};

const domIcons: Record<Domain, string> = {
  cctv: '📷',
  access: '🔑',
  machine: '⚙️',
  network: '🌐',
};

export const demoSites: Site[] = [
  {
    id: 's1',
    name: 'Western Deals Ltd — Birmingham Warehouse',
    type: 'warehouse',
    city: 'Birmingham',
    address: 'Unit 4, Sparkhill Industrial Estate, B11 3AA',
    contact: 'Muhammad Salman',
    contactEmail: 'salman@westerndeals.co.uk',
    sources: { cctv: true, access: true, machine: true, network: true },
    monitoring: false,
    created: '2026-05-01T09:00:00.000Z',
    cctvSystem: 'Hikvision',
    accessSystem: 'Paxton Net2',
    edgeHardware: 'NVIDIA Jetson Orin Nano Super',
    operatingHours: '07:00–19:00',
    cameraCount: 8,
    baselineDay: 14,
  },
  {
    id: 's2',
    name: 'Habib Trading Ltd — Newport Depot',
    type: 'logistics',
    city: 'Newport',
    address: '22 Maesglas Industrial Estate, NP20 2AE',
    contact: 'Shahzad Habib',
    contactEmail: 'shahzad@habibtrading.co.uk',
    sources: { cctv: true, access: true, machine: true, network: false },
    monitoring: false,
    created: '2026-05-01T09:00:00.000Z',
    cctvSystem: 'Dahua',
    accessSystem: 'Paxton Net2',
    edgeHardware: 'NVIDIA Jetson Orin Nano Super',
    operatingHours: '06:00–22:00',
    cameraCount: 6,
    baselineDay: 14,
  },
  {
    id: 's3',
    name: 'Unique Wall Art Ltd — Production Workshop',
    type: 'workshop',
    city: 'Newport',
    address: '14 Commercial Road, Newport, NP20 1LU',
    contact: 'Zameer Hussain',
    contactEmail: 'zameer@uniquewallart.co.uk',
    sources: { cctv: true, access: true, machine: true, network: true },
    monitoring: false,
    created: '2026-05-01T09:00:00.000Z',
    cctvSystem: 'Axis',
    accessSystem: 'HID',
    edgeHardware: 'Raspberry Pi 5 + AI HAT+',
    operatingHours: '08:00–18:00',
    cameraCount: 6,
    baselineDay: 14,
  },
];

const defaultTeam: TeamMember[] = [
  { id: 't1', name: 'Muhammad Ashhar', role: 'Platform Admin', email: 'ashhar@cpsl.co.uk', sites: ['s1', 's2', 's3'], status: 'active' },
  { id: 't2', name: 'Muhammad Asil Shahzad', role: 'Platform Admin', email: 'asil@cpsl.co.uk', sites: ['s1', 's2', 's3'], status: 'active' },
  { id: 't3', name: 'Muhammad Salman', role: 'Site Manager', email: 'salman@westerndeals.co.uk', sites: ['s1'], status: 'active' },
  { id: 't4', name: 'Shahzad Habib', role: 'Site Manager', email: 'shahzad@habibtrading.co.uk', sites: ['s2'], status: 'invited' },
];

const defaultRules: AlertRule[] = [
  { id: 'r1', name: 'After-Hours Motion + Unbadged Entry', domains: ['cctv', 'access'], threshold: 70, severity: 'critical', enabled: true },
  { id: 'r2', name: 'Unscheduled Machine Stoppage + Network Probe', domains: ['machine', 'network'], threshold: 75, severity: 'high', enabled: true },
  { id: 'r3', name: 'Tailgating Detection (Dual Entry / Single Scan)', domains: ['cctv', 'access'], threshold: 65, severity: 'high', enabled: true },
  { id: 'r4', name: 'Unknown MAC on Operations VLAN After Access', domains: ['access', 'network'], threshold: 80, severity: 'critical', enabled: true },
  { id: 'r5', name: 'Repeated Badge Credential Failures', domains: ['access'], threshold: 60, severity: 'medium', enabled: false },
  { id: 'r6', name: 'Port Scan Against Local Server / NVR', domains: ['network'], threshold: 85, severity: 'high', enabled: true },
];

export const defaultSettings: Settings = {
  siteName: 'CPSL Platform',
  siteType: 'platform',
  contactEmail: 'ashhar@cpsl.co.uk',
  subscriptionLevel: 'multisite',
  notifications: {
    emailAlerts: true,
    smsAlerts: false,
    incidentNotifications: true,
  },
  dataRetention: 90,
  twoFactorEnabled: false,
  sessionTimeout: '30',
  integrations: {
    slack: { configured: false },
    teams: { configured: false },
    webhooks: { configured: false },
  },
};

const defaultMonitoring: MonitoringSession = {
  isActive: false,
  startTime: null,
  elapsedSeconds: 0,
  activeSiteId: null,
};

function safeSave(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to persist ${key}:`, err);
  }
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function buildDemoSiteDataMap(sites: Site[]): Record<string, SiteMonitoringData> {
  const map: Record<string, SiteMonitoringData> = {};
  for (const s of sites) {
    map[s.id] = createInitialSiteData(s);
  }
  return map;
}

const initialState: AppState = {
  screen: 'login',
  sites: [],
  siteDataById: {},
  allIncidents: [],
  activeSite: null,
  selectedSiteIds: [],
  user: null,
  modalIncident: null,
  detailIncident: null,
  team: defaultTeam,
  alertRules: defaultRules,
  settings: defaultSettings,
  evidencePacksExported: 0,
  isAuthenticated: false,
  monitoring: defaultMonitoring,
};

function getOrInitSiteData(state: AppState, siteId: string): SiteMonitoringData {
  if (state.siteDataById[siteId]) return state.siteDataById[siteId];
  const site = state.sites.find(s => s.id === siteId);
  if (site) return createInitialSiteData(site);
  return createInitialSiteData({
    id: siteId,
    name: 'Site',
    type: 'warehouse',
    city: '',
    address: '',
    contact: '',
    contactEmail: '',
    sources: { cctv: true, access: true, machine: true, network: true },
    monitoring: false,
    created: new Date().toISOString(),
    baselineDay: 0,
  });
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_SCREEN':
      return { ...state, screen: action.screen };

    case 'ADD_SITE': {
      const sites = [...state.sites, action.site];
      const freshData = createInitialSiteData(action.site);
      const siteDataById = { ...state.siteDataById, [action.site.id]: freshData };
      safeSave('cpsl_sites', sites);
      safeSave('cpsl_site_data', siteDataById);
      return {
        ...state,
        sites,
        siteDataById,
        activeSite: action.openImmediately ? action.site : state.activeSite,
        selectedSiteIds: action.openImmediately ? [action.site.id] : state.selectedSiteIds,
      };
    }

    case 'DELETE_SITE': {
      const sites = state.sites.filter(s => s.id !== action.id);
      const siteDataById = { ...state.siteDataById };
      delete siteDataById[action.id];
      const allIncidents = state.allIncidents.filter(i => i.siteId !== action.id);
      const wasActive = state.activeSite?.id === action.id;
      const nextActive = wasActive ? (sites[0] || null) : state.activeSite;
      const nextSelected = state.selectedSiteIds.filter(sid => sid !== action.id);
      const selectedSiteIds = nextSelected.length > 0 ? nextSelected : nextActive ? [nextActive.id] : [];
      const wasMonitored = state.monitoring.activeSiteId === action.id;
      const monitoring = wasMonitored ? defaultMonitoring : state.monitoring;
      safeSave('cpsl_sites', sites);
      safeSave('cpsl_site_data', siteDataById);
      safeSave('cpsl_incidents', allIncidents);
      if (wasMonitored && typeof window !== 'undefined') {
        localStorage.removeItem('cpsl_monitoring');
      }
      return {
        ...state,
        sites,
        siteDataById,
        allIncidents,
        activeSite: nextActive,
        selectedSiteIds,
        monitoring,
      };
    }

    case 'UPDATE_SITE': {
      const sites = state.sites.map(s => (s.id === action.site.id ? action.site : s));
      safeSave('cpsl_sites', sites);
      const activeSite = state.activeSite?.id === action.site.id ? action.site : state.activeSite;
      return { ...state, sites, activeSite };
    }

    case 'ADD_INCIDENT': {
      if (state.allIncidents.some(i => i.id === action.incident.id)) return state;
      const allIncidents = [...state.allIncidents, action.incident];
      const currentSiteData = getOrInitSiteData(state, action.siteId);
      const updatedQueue = [action.incident, ...currentSiteData.incidentQueue.filter(i => i.id !== action.incident.id)];
      const siteDataById = {
        ...state.siteDataById,
        [action.siteId]: {
          ...currentSiteData,
          incidentQueue: updatedQueue,
        },
      };
      safeSave('cpsl_incidents', allIncidents);
      safeSave('cpsl_site_data', siteDataById);
      return { ...state, allIncidents, siteDataById };
    }

    case 'RATE_INCIDENT': {
      const updateInc = (inc: Incident) =>
        inc.id === action.incidentId ? { ...inc, rating: action.rating } : inc;

      const allIncidents = state.allIncidents.map(updateInc);
      const currentSiteData = getOrInitSiteData(state, action.siteId);
      const siteDataById = {
        ...state.siteDataById,
        [action.siteId]: {
          ...currentSiteData,
          incidentQueue: currentSiteData.incidentQueue.map(updateInc),
          activeScenario:
            currentSiteData.activeScenario?.id === action.incidentId
              ? updateInc(currentSiteData.activeScenario)
              : currentSiteData.activeScenario,
        },
      };
      safeSave('cpsl_incidents', allIncidents);
      safeSave('cpsl_site_data', siteDataById);
      return {
        ...state,
        allIncidents,
        siteDataById,
        modalIncident: state.modalIncident?.id === action.incidentId ? updateInc(state.modalIncident) : state.modalIncident,
        detailIncident: state.detailIncident?.id === action.incidentId ? updateInc(state.detailIncident) : state.detailIncident,
      };
    }

    case 'TOGGLE_ACTION_DONE': {
      const stamp = new Date().toLocaleTimeString();
      const toggleInc = (inc: Incident): Incident => {
        if (inc.id !== action.incidentId) return inc;
        const nextMap = { ...(inc.completedActions || {}) };
        if (nextMap[action.stepIndex]) {
          delete nextMap[action.stepIndex];
        } else {
          nextMap[action.stepIndex] = stamp;
        }
        return { ...inc, completedActions: nextMap };
      };

      const allIncidents = state.allIncidents.map(toggleInc);
      const siteDataById: Record<string, SiteMonitoringData> = {};
      for (const [sid, sData] of Object.entries(state.siteDataById)) {
        siteDataById[sid] = {
          ...sData,
          incidentQueue: sData.incidentQueue.map(toggleInc),
          activeScenario: sData.activeScenario ? toggleInc(sData.activeScenario) : null,
        };
      }
      safeSave('cpsl_incidents', allIncidents);
      safeSave('cpsl_site_data', siteDataById);
      return {
        ...state,
        allIncidents,
        siteDataById,
        modalIncident: state.modalIncident ? toggleInc(state.modalIncident) : null,
        detailIncident: state.detailIncident ? toggleInc(state.detailIncident) : null,
      };
    }

    case 'SET_ACTIVE_SITE': {
      // Ensure this site has an entry in siteDataById and default selectedSiteIds strictly to this site
      if (!action.site) return { ...state, activeSite: null, selectedSiteIds: [] };
      const existing = state.siteDataById[action.site.id];
      const siteDataById = existing
        ? state.siteDataById
        : { ...state.siteDataById, [action.site.id]: createInitialSiteData(action.site) };
      if (!existing) safeSave('cpsl_site_data', siteDataById);
      return { ...state, activeSite: action.site, selectedSiteIds: [action.site.id], siteDataById };
    }

    case 'SET_SELECTED_SITE_IDS':
      return { ...state, selectedSiteIds: action.siteIds };

    case 'CLEAR_SELECTED_INCIDENTS': {
      const targetSet = new Set(action.siteIds);
      const allIncidents = state.allIncidents.filter(i => !(i.siteId && targetSet.has(i.siteId)));
      const siteDataById = { ...state.siteDataById };
      for (const sid of action.siteIds) {
        const cur = siteDataById[sid];
        if (cur) {
          siteDataById[sid] = {
            ...cur,
            incidentQueue: [],
            activeScenario: null,
            alertActive: false,
            alertTitle: '',
            chainEvents: [],
            threatScore: null,
            confidence: 0,
            narText: '',
            narActive: false,
            narReady: false,
            siteRisk: 'Low',
          };
        }
      }
      safeSave('cpsl_incidents', allIncidents);
      safeSave('cpsl_site_data', siteDataById);
      return { ...state, allIncidents, siteDataById };
    }

    case 'RECORD_EVIDENCE_PACK': {
      const next = state.evidencePacksExported + 1;
      safeSave('cpsl_packs_exported', next);
      return { ...state, evidencePacksExported: next };
    }

    case 'RESET_DEMO_STORAGE': {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('cpsl_sites');
        localStorage.removeItem('cpsl_site_data');
        localStorage.removeItem('cpsl_incidents');
        localStorage.removeItem('cpsl_settings');
        localStorage.removeItem('cpsl_rules');
        localStorage.removeItem('cpsl_team');
        localStorage.removeItem('cpsl_monitoring');
        localStorage.removeItem('cpsl_packs_exported');
        localStorage.setItem('cpsl_storage_version', 'cpsl_v2');
      }
      const siteDataById = buildDemoSiteDataMap(demoSites);
      safeSave('cpsl_sites', demoSites);
      safeSave('cpsl_site_data', siteDataById);
      return {
        ...state,
        sites: demoSites,
        siteDataById,
        allIncidents: [],
        activeSite: demoSites[0],
        selectedSiteIds: [demoSites[0].id],
        settings: defaultSettings,
        evidencePacksExported: 0,
        alertRules: defaultRules,
        team: defaultTeam,
        monitoring: defaultMonitoring,
        modalIncident: null,
        detailIncident: null,
      };
    }

    case 'SET_USER':
      return { ...state, user: action.user };

    case 'SET_MODAL_INCIDENT':
      return { ...state, modalIncident: action.incident };

    case 'SET_DETAIL_INCIDENT':
      return { ...state, detailIncident: action.incident };

    case 'ADD_TEAM_MEMBER': {
      const team = [...state.team, action.member];
      safeSave('cpsl_team', team);
      return { ...state, team };
    }

    case 'REMOVE_TEAM_MEMBER': {
      const team = state.team.filter(m => m.id !== action.id);
      safeSave('cpsl_team', team);
      return { ...state, team };
    }

    case 'TOGGLE_RULE': {
      const alertRules = state.alertRules.map(r => (r.id === action.id ? { ...r, enabled: !r.enabled } : r));
      safeSave('cpsl_rules', alertRules);
      return { ...state, alertRules };
    }

    case 'ADD_RULE': {
      const alertRules = [...state.alertRules, action.rule];
      safeSave('cpsl_rules', alertRules);
      return { ...state, alertRules };
    }

    case 'UPDATE_RULE': {
      const alertRules = state.alertRules.map(r => (r.id === action.rule.id ? action.rule : r));
      safeSave('cpsl_rules', alertRules);
      return { ...state, alertRules };
    }

    case 'DELETE_RULE': {
      const alertRules = state.alertRules.filter(r => r.id !== action.id);
      safeSave('cpsl_rules', alertRules);
      return { ...state, alertRules };
    }

    case 'HYDRATE_STORAGE': {
      const plan = getPlanConfig(action.settings.subscriptionLevel);
      const firstSite = action.sites[0] || null;
      return {
        ...state,
        sites: action.sites,
        siteDataById: action.siteDataById,
        allIncidents: action.incidents,
        settings: {
          ...action.settings,
          subscriptionLevel: plan.id,
          dataRetention: Math.min(action.settings.dataRetention || 90, plan.maxRetentionDays),
        },
        evidencePacksExported: action.evidencePacksExported,
        alertRules: action.alertRules,
        team: action.team,
        monitoring: action.monitoring,
        activeSite: firstSite,
        selectedSiteIds: firstSite ? [firstSite.id] : [],
      };
    }

    case 'SET_SETTINGS': {
      const plan = getPlanConfig(action.settings.subscriptionLevel);
      const clampedSettings: Settings = {
        ...action.settings,
        subscriptionLevel: plan.id,
        dataRetention: Math.min(action.settings.dataRetention, plan.maxRetentionDays),
      };
      safeSave('cpsl_settings', clampedSettings);
      const activeId = state.activeSite?.id || state.sites[0]?.id;
      const selectedSiteIds = !plan.hasMultiSite && activeId ? [activeId] : state.selectedSiteIds;
      const screen = !plan.hasMultiSite && state.screen === 'multiSite' ? 'dashboard' : state.screen;
      return { ...state, settings: clampedSettings, selectedSiteIds, screen };
    }

    case 'UPDATE_SETTINGS': {
      const merged = { ...state.settings, ...action.settings };
      const plan = getPlanConfig(merged.subscriptionLevel);
      const clampedSettings: Settings = {
        ...merged,
        subscriptionLevel: plan.id,
        dataRetention: Math.min(merged.dataRetention, plan.maxRetentionDays),
      };
      safeSave('cpsl_settings', clampedSettings);
      const activeId = state.activeSite?.id || state.sites[0]?.id;
      const selectedSiteIds = !plan.hasMultiSite && activeId ? [activeId] : state.selectedSiteIds;
      const screen = !plan.hasMultiSite && state.screen === 'multiSite' ? 'dashboard' : state.screen;
      return { ...state, settings: clampedSettings, selectedSiteIds, screen };
    }

    case 'SET_AUTHENTICATED':
      return { ...state, isAuthenticated: action.isAuthenticated };

    case 'START_MONITORING': {
      const monitoring: MonitoringSession = {
        isActive: true,
        startTime: new Date().toISOString(),
        elapsedSeconds: 0,
        activeSiteId: action.siteId,
      };
      const sites = state.sites.map(s => ({ ...s, monitoring: s.id === action.siteId }));
      safeSave('cpsl_monitoring', monitoring);
      safeSave('cpsl_sites', sites);
      const activeSite = state.activeSite ? { ...state.activeSite, monitoring: state.activeSite.id === action.siteId } : null;
      return { ...state, monitoring, sites, activeSite };
    }

    case 'STOP_MONITORING': {
      const monitoring = defaultMonitoring;
      const sites = state.sites.map(s => (s.monitoring ? { ...s, monitoring: false } : s));
      if (typeof window !== 'undefined') localStorage.removeItem('cpsl_monitoring');
      safeSave('cpsl_sites', sites);
      const activeSite = state.activeSite ? { ...state.activeSite, monitoring: false } : null;
      return { ...state, monitoring, sites, activeSite };
    }

    case 'PAUSE_MONITORING': {
      const monitoring = { ...state.monitoring, isActive: false, pausedAt: state.monitoring.elapsedSeconds };
      safeSave('cpsl_monitoring', monitoring);
      return { ...state, monitoring };
    }

    case 'RESUME_MONITORING': {
      const monitoring = { ...state.monitoring, isActive: true, startTime: new Date().toISOString() };
      safeSave('cpsl_monitoring', monitoring);
      return { ...state, monitoring };
    }

    case 'UPDATE_MONITORING_TIME': {
      const monitoring = { ...state.monitoring, elapsedSeconds: action.elapsedSeconds };
      return { ...state, monitoring };
    }

    case 'UPDATE_SITE_DATA': {
      const prev = getOrInitSiteData(state, action.siteId);
      const next = { ...prev, ...action.data };
      const siteDataById = { ...state.siteDataById, [action.siteId]: next };
      safeSave('cpsl_site_data', siteDataById);
      return { ...state, siteDataById };
    }

    case 'ADD_FEED_ITEM': {
      const prev = getOrInitSiteData(state, action.siteId);
      const feeds = {
        ...prev.feeds,
        [action.domain]: [action.item, ...prev.feeds[action.domain]].slice(0, 14),
      };
      const counts = {
        ...prev.counts,
        [action.domain]: prev.counts[action.domain] + 1,
      };
      const timeline = [
        {
          icon: domIcons[action.domain],
          color: domColors[action.domain],
          ev: action.item.event,
          time: action.item.time,
        },
        ...prev.timeline,
      ].slice(0, 8);

      // Gradually collect anchors & increase baseline readiness while monitoring
      const newTotal = prev.totalEvents + 1;
      const nextProgress = prev.baselineProgress < 100 ? Math.min(100, prev.baselineProgress + 4) : 100;
      const nextClockProfiles = prev.clockProfiles.map(cp => {
        if (cp.domain !== action.domain) return cp;
        const anchors = cp.anchorsCollected + 1;
        const reconciled = cp.reconciled || anchors >= 3;
        return {
          ...cp,
          anchorsCollected: anchors,
          reconciled,
          uncertaintyLabel: reconciled && cp.uncertaintyLabel === 'Unreconciled' ? '±3s' : cp.uncertaintyLabel,
        };
      });
      const reconciledCount = nextClockProfiles.filter(c => c.reconciled).length;
      const readiness = nextClockProfiles.length > 0
        ? Math.round((reconciledCount / nextClockProfiles.length) * 60 + nextProgress * 0.4)
        : prev.siteReadiness;

      const next: SiteMonitoringData = {
        ...prev,
        feeds,
        counts,
        totalEvents: newTotal,
        timeline,
        latency: action.latency ?? prev.latency,
        cpuUsage: action.cpuUsage ?? prev.cpuUsage,
        baselineProgress: nextProgress,
        clockProfiles: nextClockProfiles,
        siteReadiness: Math.max(prev.siteReadiness, readiness),
        avgDailyEvents: prev.avgDailyEvents === 0 ? newTotal : prev.avgDailyEvents,
      };
      const siteDataById = { ...state.siteDataById, [action.siteId]: next };
      safeSave('cpsl_site_data', siteDataById);
      return { ...state, siteDataById };
    }

    case 'FAST_FORWARD_BASELINE': {
      const site = state.sites.find(s => s.id === action.siteId);
      if (!site) return state;
      const prev = getOrInitSiteData(state, action.siteId);
      const updatedSite: Site = { ...site, baselineDay: 14 };
      const sites = state.sites.map(s => (s.id === action.siteId ? updatedSite : s));
      const clockProfiles = buildClockProfiles(updatedSite, true);
      const activityBars = buildActivityBars(updatedSite, true);
      const enabledCount = Object.values(updatedSite.sources).filter(Boolean).length;
      const next: SiteMonitoringData = {
        ...prev,
        clockProfiles,
        activityBars,
        baselineProgress: 100,
        baselineDays: 14,
        siteReadiness: Math.min(98, 60 + enabledCount * 9),
        avgDailyEvents: prev.avgDailyEvents > 20 ? prev.avgDailyEvents : 640,
      };
      const siteDataById = { ...state.siteDataById, [action.siteId]: next };
      safeSave('cpsl_sites', sites);
      safeSave('cpsl_site_data', siteDataById);
      return {
        ...state,
        sites,
        siteDataById,
        activeSite: state.activeSite?.id === action.siteId ? updatedSite : state.activeSite,
      };
    }

    case 'CLEAR_SITE_DATA': {
      const site = state.sites.find(s => s.id === action.siteId);
      if (!site) return state;
      const fresh = createInitialSiteData({ ...site, baselineDay: 0 });
      const siteDataById = { ...state.siteDataById, [action.siteId]: fresh };
      const allIncidents = state.allIncidents.filter(i => i.siteId !== action.siteId);
      safeSave('cpsl_site_data', siteDataById);
      safeSave('cpsl_incidents', allIncidents);
      return { ...state, siteDataById, allIncidents };
    }

    case 'LOGOUT': {
      const sites = state.sites.map(s => (s.monitoring ? { ...s, monitoring: false } : s));
      safeSave('cpsl_sites', sites);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('cpsl_monitoring');
      }
      return {
        ...state,
        sites,
        user: null,
        isAuthenticated: false,
        monitoring: defaultMonitoring,
        modalIncident: null,
        detailIncident: null,
        screen: 'login',
      };
    }

    default:
      return state;
  }
}

interface StoreContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  triggerSiteScenario: (siteId: string, scenarioIndex?: number) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const scenarioTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Hydrate all persisted per-site state once on mount
  useEffect(() => {
    const STORAGE_SCHEMA_VERSION = 'cpsl_v2';
    if (localStorage.getItem('cpsl_storage_version') !== STORAGE_SCHEMA_VERSION) {
      localStorage.removeItem('cpsl_sites');
      localStorage.removeItem('cpsl_site_data');
      localStorage.removeItem('cpsl_incidents');
      localStorage.removeItem('cpsl_settings');
      localStorage.removeItem('cpsl_rules');
      localStorage.removeItem('cpsl_team');
      localStorage.removeItem('cpsl_monitoring');
      localStorage.removeItem('cpsl_packs_exported');
      localStorage.setItem('cpsl_storage_version', STORAGE_SCHEMA_VERSION);
    }

    const rawSites = localStorage.getItem('cpsl_sites');
    const sites = safeParse<Site[]>(rawSites, demoSites);
    if (!rawSites) safeSave('cpsl_sites', demoSites);

    const rawSiteData = localStorage.getItem('cpsl_site_data');
    const parsedSiteData = safeParse<Record<string, SiteMonitoringData>>(rawSiteData, {});
    const defaultMap = buildDemoSiteDataMap(sites);
    const mergedSiteData: Record<string, SiteMonitoringData> = { ...defaultMap, ...parsedSiteData };
    if (!rawSiteData) safeSave('cpsl_site_data', mergedSiteData);

    const rawIncidents = safeParse<Incident[]>(localStorage.getItem('cpsl_incidents'), []);
    const incidents = rawIncidents.map(inc => {
      if (inc.siteId) return inc;
      const matched = sites.find(s => s.name === inc.siteName);
      return matched ? { ...inc, siteId: matched.id } : inc;
    });
    const rawSettings = safeParse<Settings>(localStorage.getItem('cpsl_settings'), defaultSettings);
    const settings: Settings = {
      ...defaultSettings,
      ...rawSettings,
      subscriptionLevel: normalizePlanTier(rawSettings.subscriptionLevel),
    };
    const evidencePacksExported = safeParse<number>(localStorage.getItem('cpsl_packs_exported'), 0);
    const alertRules = safeParse<AlertRule[]>(localStorage.getItem('cpsl_rules'), defaultRules);
    const team = safeParse<TeamMember[]>(localStorage.getItem('cpsl_team'), defaultTeam);
    const monitoring = safeParse<MonitoringSession>(localStorage.getItem('cpsl_monitoring'), defaultMonitoring);

    dispatch({
      type: 'HYDRATE_STORAGE',
      sites,
      siteDataById: mergedSiteData,
      incidents,
      settings,
      alertRules,
      team,
      monitoring,
      evidencePacksExported,
    });
  }, []);

  const clearScenarioTimers = useCallback(() => {
    scenarioTimersRef.current.forEach(clearTimeout);
    scenarioTimersRef.current = [];
  }, []);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const triggerSiteScenario = useCallback((siteId: string, scenarioIndex = 0) => {
    clearScenarioTimers();
    const cur = stateRef.current;
    const site = cur.sites.find(s => s.id === siteId);
    if (!site) return;

    const sData = cur.siteDataById[siteId];
    const scenarios = buildSiteScenarios(site, sData);
    const sc = scenarios[scenarioIndex] || scenarios[0];
    if (!sc) return;

    const riskLevel = sc.severity === 'critical' ? 'Critical' : sc.severity === 'high' ? 'High' : 'Medium';

    dispatch({ type: 'ADD_INCIDENT', siteId, incident: sc });
    dispatch({
      type: 'UPDATE_SITE_DATA',
      siteId,
      data: {
        activeScenario: sc,
        alertActive: true,
        alertTitle: `Chain ID: ${sc.id} — ${sc.title}`,
        siteRisk: riskLevel,
        chainEvents: [],
        threatScore: null,
        confidence: 0,
        narText: '',
        narActive: false,
        narReady: false,
      },
    });

    let step = 0;
    const evs = sc.chain;

    const runStep = () => {
      const latest = stateRef.current;
      // Only proceed if monitoring is still active for this specific site (or user manually triggered)
      if (step >= evs.length) {
        dispatch({
          type: 'UPDATE_SITE_DATA',
          siteId,
          data: {
            threatScore: parseInt(sc.threatScore, 10),
            confidence: sc.confidence,
            chainLatency: sc.latency,
            narText: sc.narrative,
            narActive: true,
            narReady: true,
            activeScenario: sc,
            alertActive: true,
            siteRisk: riskLevel,
          },
        });
        return;
      }

      const e = evs[step];
      const nowTime = new Date().toTimeString().slice(0, 8);
      dispatch({
        type: 'ADD_FEED_ITEM',
        siteId,
        domain: e.domain,
        item: {
          id: `${siteId}-${Date.now()}-${step}`,
          icon: domIcons[e.domain],
          event: `${e.label}${e.evidenceId ? ` [${e.evidenceTag || 'O'}; ${e.evidenceId}]` : ''}`,
          time: nowTime,
          isAnom: true,
          domain: e.domain,
        },
      });

      const pct = (step + 1) / evs.length;
      const prevChain = latest.siteDataById[siteId]?.chainEvents || [];
      dispatch({
        type: 'UPDATE_SITE_DATA',
        siteId,
        data: {
          threatScore: Math.floor(pct * parseInt(sc.threatScore, 10)),
          confidence: Math.floor(pct * sc.confidence),
          chainLatency: sc.latency,
          chainEvents: [
            ...prevChain,
            {
              domain: e.domain,
              label: e.label,
              time: nowTime,
              conf: e.conf,
              evidenceTag: e.evidenceTag,
              evidenceId: e.evidenceId,
              clockNote: e.clockNote,
            },
          ],
        },
      });

      step++;
      scenarioTimersRef.current.push(setTimeout(runStep, 2200));
    };

    scenarioTimersRef.current.push(setTimeout(runStep, 800));
  }, [clearScenarioTimers]);

  // Single centralized monitoring loop tied strictly to monitoring.activeSiteId
  useEffect(() => {
    if (!state.monitoring.isActive || !state.monitoring.activeSiteId) {
      clearScenarioTimers();
      return;
    }

    const targetSiteId = state.monitoring.activeSiteId;

    const feedTimer = setInterval(() => {
      const cur = stateRef.current;
      const site = cur.sites.find(s => s.id === targetSiteId);
      if (!site) return;

      const enabledDomains = (['cctv', 'access', 'machine', 'network'] as Domain[]).filter(
        d => site.sources[d]
      );
      if (enabledDomains.length === 0) return;

      const d = enabledDomains[Math.floor(Math.random() * enabledDomains.length)];
      const cameras = cur.siteDataById[targetSiteId]?.cameras || [];
      const eventText = getSiteNormalEvent(site, d, cameras);

      dispatch({
        type: 'ADD_FEED_ITEM',
        siteId: targetSiteId,
        domain: d,
        item: {
          id: `${targetSiteId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          icon: domIcons[d],
          event: eventText,
          time: new Date().toTimeString().slice(0, 8),
          isAnom: false,
          domain: d,
        },
        latency: Math.floor(Math.random() * 60 + 180),
        cpuUsage: Math.floor(Math.random() * 14 + 16),
      });
    }, 3500);

    // Trigger first tailored scenario automatically after 18s of active monitoring
    const autoScenarioTimer = setTimeout(() => {
      const cur = stateRef.current;
      if (cur.monitoring.isActive && cur.monitoring.activeSiteId === targetSiteId) {
        triggerSiteScenario(targetSiteId, 0);
      }
    }, 18000);

    return () => {
      clearInterval(feedTimer);
      clearTimeout(autoScenarioTimer);
    };
  }, [state.monitoring.isActive, state.monitoring.activeSiteId, clearScenarioTimers, triggerSiteScenario]);

  return (
    <StoreContext.Provider value={{ state, dispatch, triggerSiteScenario }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

export function buildScenarios(site: Site): Incident[] {
  return buildSiteScenarios(site);
}

export { createInitialSiteData };
export type { SiteMonitoringData };
