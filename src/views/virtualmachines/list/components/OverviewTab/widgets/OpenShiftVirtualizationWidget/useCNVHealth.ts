import { useMemo } from 'react';

import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import type { PrometheusResponse } from '@openshift-console/dynamic-plugin-sdk';
import { HealthState, PrometheusEndpoint } from '@openshift-console/dynamic-plugin-sdk';
import { useFleetPrometheusPoll } from '@stolostron/multicluster-sdk';

import useOverviewScopeClusters from '../../hooks/useOverviewScopeClusters';
import { HCO_HEALTH_QUERY, processHealthResults } from './utils';

const filterClustersToScope = (
  clusters: string[],
  allClustersPage: boolean,
  scope?: string[],
): string[] => {
  if (!allClustersPage || isEmpty(scope)) {
    return clusters;
  }
  const scopeSet = new Set(scope);
  return clusters.filter((name) => scopeSet.has(name));
};

type UseCNVHealthResult = {
  criticalClusters: string[];
  criticalCount: number;
  degradedClusters: string[];
  degradedCount: number;
  error: null | unknown;
  healthState: HealthState;
  loaded: boolean;
};

export const useCNVHealth = (cluster?: string, allClustersPage = false): UseCNVHealthResult => {
  const scopeClusters = useOverviewScopeClusters(cluster);
  const [response, loaded, error] = useFleetPrometheusPoll({
    allClusters: allClustersPage,
    cluster,
    endpoint: PrometheusEndpoint.QUERY,
    query: HCO_HEALTH_QUERY,
  });

  return useMemo(() => {
    if (!response || error) {
      return {
        criticalClusters: [],
        criticalCount: 0,
        degradedClusters: [],
        degradedCount: 0,
        error: error ?? null,
        healthState: HealthState.NOT_AVAILABLE,
        loaded,
      };
    }

    const results = (response as PrometheusResponse)?.data?.result || [];
    const { clusterHealthState, criticalClusters, degradedClusters } = processHealthResults(
      results,
      cluster,
    );

    const scopedCriticalClusters = filterClustersToScope(
      criticalClusters,
      allClustersPage,
      scopeClusters,
    );
    const scopedDegradedClusters = filterClustersToScope(
      degradedClusters,
      allClustersPage,
      scopeClusters,
    );

    return {
      criticalClusters: scopedCriticalClusters,
      criticalCount: scopedCriticalClusters?.length,
      degradedClusters: scopedDegradedClusters,
      degradedCount: scopedDegradedClusters?.length,
      error: null,
      healthState: clusterHealthState,
      loaded,
    };
  }, [allClustersPage, cluster, error, loaded, response, scopeClusters]);
};
