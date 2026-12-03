'use client';

import { useStore } from '@/lib/store';
import { getPlanConfig } from '@/lib/plans';
import ConfirmModal from './ConfirmModal';

interface PackLimitModalProps {
  open: boolean;
  onClose: () => void;
}

export default function PackLimitModal({ open, onClose }: PackLimitModalProps) {
  const { state, dispatch } = useStore();
  const plan = getPlanConfig(state.settings.subscriptionLevel);

  return (
    <ConfirmModal
      open={open}
      title="Annual Evidence Pack Limit Reached"
      message={`Your ${plan.name} plan (${plan.priceLabel}) includes ${plan.evidencePackLimit} sealed evidence packs per year (${state.evidencePacksExported}/${plan.evidencePackLimit} used).`}
      detail="Upgrade to Pro (£449/mo) or Multi-site (£1,200/4 sites) in Settings for unlimited Evidence Packs and Insurer Risk & Claims Reports."
      confirmLabel="Upgrade Plan →"
      cancelLabel="Close"
      variant="primary"
      onConfirm={() => {
        dispatch({ type: 'SET_MODAL_INCIDENT', incident: null });
        dispatch({ type: 'SET_SCREEN', screen: 'settings' });
      }}
      onClose={onClose}
    />
  );
}
