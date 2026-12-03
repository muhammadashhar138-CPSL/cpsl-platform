import { useCallback } from 'react';
import { useStore } from './store';
import { ChainTimelineEvent, Domain, FeedItem, Incident, TimelineEntry } from './types';
import { createInitialSiteData } from './siteEngine';

export function useMonitoringData(siteId?: string) {
  const { state, dispatch } = useStore();
  const targetId = siteId || state.activeSite?.id || '';
  const data =
    (targetId && state.siteDataById[targetId]) ||
    (state.activeSite ? createInitialSiteData(state.activeSite) : undefined);

  const addFeedItem = useCallback(
    (domain: Domain, event: string, isAnom: boolean) => {
      if (!targetId) return;
      const item: FeedItem = {
        id: `${targetId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        icon: { cctv: '📷', access: '🔑', machine: '⚙️', network: '🌐' }[domain],
        event,
        time: new Date().toTimeString().slice(0, 8),
        isAnom,
        domain,
      };
      dispatch({ type: 'ADD_FEED_ITEM', siteId: targetId, domain, item });
    },
    [dispatch, targetId]
  );

  const setAlertState = useCallback(
    (alertActive: boolean, alertTitle: string) => {
      if (!targetId) return;
      dispatch({
        type: 'UPDATE_SITE_DATA',
        siteId: targetId,
        data: { alertActive, alertTitle },
      });
    },
    [dispatch, targetId]
  );

  const setNarrativeState = useCallback(
    (narText: string, narActive: boolean, narReady: boolean, threatScore: number, confidence: number) => {
      if (!targetId) return;
      dispatch({
        type: 'UPDATE_SITE_DATA',
        siteId: targetId,
        data: { narText, narActive, narReady, threatScore, confidence },
      });
    },
    [dispatch, targetId]
  );

  const setChainEvents = useCallback(
    (chainEvents: ChainTimelineEvent[]) => {
      if (!targetId) return;
      dispatch({
        type: 'UPDATE_SITE_DATA',
        siteId: targetId,
        data: { chainEvents },
      });
    },
    [dispatch, targetId]
  );

  const setSiteRisk = useCallback(
    (siteRisk: string) => {
      if (!targetId) return;
      dispatch({
        type: 'UPDATE_SITE_DATA',
        siteId: targetId,
        data: { siteRisk },
      });
    },
    [dispatch, targetId]
  );

  const setIncidentQueue = useCallback(
    (incidentQueue: Incident[]) => {
      if (!targetId) return;
      dispatch({
        type: 'UPDATE_SITE_DATA',
        siteId: targetId,
        data: { incidentQueue },
      });
    },
    [dispatch, targetId]
  );

  const setTimeline = useCallback(
    (timeline: TimelineEntry[]) => {
      if (!targetId) return;
      dispatch({
        type: 'UPDATE_SITE_DATA',
        siteId: targetId,
        data: { timeline },
      });
    },
    [dispatch, targetId]
  );

  const setActiveScenario = useCallback(
    (scenario: Incident | null) => {
      if (!targetId) return;
      dispatch({
        type: 'UPDATE_SITE_DATA',
        siteId: targetId,
        data: { activeScenario: scenario },
      });
    },
    [dispatch, targetId]
  );

  const clearData = useCallback(() => {
    if (!targetId) return;
    dispatch({ type: 'CLEAR_SITE_DATA', siteId: targetId });
  }, [dispatch, targetId]);

  return {
    data,
    addFeedItem,
    setAlertState,
    setNarrativeState,
    setChainEvents,
    setSiteRisk,
    setIncidentQueue,
    setTimeline,
    setActiveScenario,
    clearData,
  };
}
