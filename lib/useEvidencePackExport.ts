'use client';

import { useState, useCallback } from 'react';
import { useStore } from './store';
import { getPlanConfig } from './plans';
import { generateReport } from './report';
import { Incident } from './types';

/**
 * Enforces subscription Evidence Pack limits and records pack exports consistently
 * across all screens and modals.
 */
export function useEvidencePackExport() {
  const { state, dispatch } = useStore();
  const [packLimitModalOpen, setPackLimitModalOpen] = useState(false);

  const plan = getPlanConfig(state.settings.subscriptionLevel);
  const packLimitReached =
    plan.evidencePackLimit !== null && state.evidencePacksExported >= plan.evidencePackLimit;

  const exportPack = useCallback(
    (inc: Incident) => {
      if (packLimitReached) {
        setPackLimitModalOpen(true);
        return;
      }
      dispatch({ type: 'RECORD_EVIDENCE_PACK' });
      generateReport(inc, plan.maxRetentionDays);
    },
    [packLimitReached, dispatch, plan.maxRetentionDays]
  );

  return {
    plan,
    packLimitReached,
    packLimitModalOpen,
    setPackLimitModalOpen,
    exportPack,
  };
}
