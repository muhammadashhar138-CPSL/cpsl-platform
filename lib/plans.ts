import { Settings } from './settingsTypes';
import { Site } from './types';

export type PlanTier = Settings['subscriptionLevel'];

export interface PlanConfig {
  id: PlanTier;
  name: string;
  priceLabel: string;
  badgeLabel: string;
  summary: string;
  maxSites: number; // 1 for Core & Pro, 999 for Multi-site
  maxCameras: number;
  accessPanelsLabel: string;
  evidencePackLimit: number | null; // null = unlimited
  maxRetentionDays: number;
  hasInsurerReport: boolean;
  hasMultiSite: boolean;
  hasApiAccess: boolean;
  hasStatisticalBaselines: boolean;
  hasFullSuspicionChain: boolean;
}

export const PLAN_CONFIG: Record<PlanTier, PlanConfig> = {
  core: {
    id: 'core',
    name: 'Core',
    priceLabel: '£199 / site / mo',
    badgeLabel: 'CORE · £199',
    summary: 'Single site · up to 16 cameras · 1 access panel · 2 evidence packs/yr · 90-day retention',
    maxSites: 1,
    maxCameras: 16,
    accessPanelsLabel: '1 access panel',
    evidencePackLimit: 2,
    maxRetentionDays: 90,
    hasInsurerReport: false,
    hasMultiSite: false,
    hasApiAccess: false,
    hasStatisticalBaselines: false,
    hasFullSuspicionChain: true,
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceLabel: '£449 / site / mo',
    badgeLabel: 'PRO · £449',
    summary: 'Single expanded site · up to 48 cameras · multi-door · unlimited packs + insurer report · 12-mo retention',
    maxSites: 1,
    maxCameras: 48,
    accessPanelsLabel: 'Multi-door access',
    evidencePackLimit: null,
    maxRetentionDays: 365,
    hasInsurerReport: true,
    hasMultiSite: false,
    hasApiAccess: false,
    hasStatisticalBaselines: true,
    hasFullSuspicionChain: true,
  },
  multisite: {
    id: 'multisite',
    name: 'Multi-site',
    priceLabel: '£1,200 / 4 sites / mo',
    badgeLabel: 'MULTI-SITE · £1,200',
    summary: 'Pro features across 4+ sites · group dashboard & benchmarking · partner console · API access',
    maxSites: 999,
    maxCameras: 48,
    accessPanelsLabel: 'Multi-door across estate',
    evidencePackLimit: null,
    maxRetentionDays: 365,
    hasInsurerReport: true,
    hasMultiSite: true,
    hasApiAccess: true,
    hasStatisticalBaselines: true,
    hasFullSuspicionChain: true,
  },
};

export function normalizePlanTier(raw?: string): PlanTier {
  if (raw === 'core' || raw === 'free' || raw === 'essential') return 'core';
  if (raw === 'pro' || raw === 'professional') return 'pro';
  if (raw === 'multisite' || raw === 'enterprise' || raw === 'assured') return 'multisite';
  return 'multisite';
}

export function getPlanConfig(tier?: string): PlanConfig {
  return PLAN_CONFIG[normalizePlanTier(tier)];
}

/**
 * Returns the sites visible under the current plan.
 * On single-site plans (Core & Pro), strictly exposes 1 site (activeSite or first site)
 * without deleting saved sites in storage if the user upgrades back to Multi-site.
 */
export function getVisibleSites(sites: Site[], activeSite: Site | null, tier?: string): Site[] {
  const cfg = getPlanConfig(tier);
  if (cfg.hasMultiSite) return sites;
  if (sites.length === 0) return [];
  const chosen = (activeSite && sites.find(s => s.id === activeSite.id)) || sites[0];
  return chosen ? [chosen] : [];
}
