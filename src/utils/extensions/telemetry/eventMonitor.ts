import { getSegmentAnalytics } from '@openshift-console/dynamic-plugin-sdk-internal';

/**
 * Leaf telemetry emitter for early Module Federation entries (e.g. acmFlags).
 * Keep this module free of `@kubevirt-utils` barrels so flag init stays light.
 */
export const eventMonitor = (eventType: string, properties?: Record<string, unknown>): void => {
  if (typeof getSegmentAnalytics !== 'function') {
    return;
  }

  const segmentAnalytics = getSegmentAnalytics();

  if (!segmentAnalytics?.analyticsEnabled) {
    return;
  }

  const payload = properties
    ? Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined))
    : undefined;

  segmentAnalytics.analytics.track(eventType, payload);
};
