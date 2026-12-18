import { useMemo } from 'react';

import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import type { PrometheusResponse } from '@openshift-console/dynamic-plugin-sdk';
import { PrometheusEndpoint } from '@openshift-console/dynamic-plugin-sdk';
import { useFleetPrometheusPoll, useHubClusterName } from '@stolostron/multicluster-sdk';

import useOverviewScopeClusters from '../../../hooks/useOverviewScopeClusters';
import {
  CPU_TOTAL_EXPR,
  CPU_USED_EXPR,
  MEMORY_TOTAL_EXPR,
  MEMORY_USED_EXPR,
  STORAGE_TOTAL_EXPR,
  STORAGE_USED_EXPR,
} from './clusterMetricConstants';
import {
  injectMultipleClustersFilter,
  injectSingleClusterFilter,
  wrapLabelReplace,
} from './clusterMetricUtils';

type FleetPollResult = PrometheusResponse;

export type ResourceUtilizationPollsResult = {
  loaded: boolean;
  totalCPU: FleetPollResult;
  totalMemory: FleetPollResult;
  totalStorage: FleetPollResult;
  usedCPU: FleetPollResult;
  usedMemory: FleetPollResult;
  usedStorage: FleetPollResult;
};

type UseResourceUtilizationPollsOptions = {
  allClusters?: boolean;
  cluster?: string;
  groupBy?: string;
};

const applyClusterScopeToExpr = (baseExpr: string, queryClusters?: string[]): string => {
  if (isEmpty(queryClusters)) return baseExpr;
  if (queryClusters?.length === 1) {
    return injectSingleClusterFilter(baseExpr, queryClusters[0]);
  }
  return injectMultipleClustersFilter(baseExpr, queryClusters);
};

const buildQuery = (baseExpr: string, groupBy?: string, queryClusters?: string[]): string => {
  const filtered = applyClusterScopeToExpr(baseExpr, queryClusters);
  if (!groupBy) return `sum(${filtered})`;
  return `sum by (${groupBy}) (${wrapLabelReplace(filtered)})`;
};

const useResourceUtilizationPolls = ({
  allClusters,
  cluster,
  groupBy,
}: UseResourceUtilizationPollsOptions): ResourceUtilizationPollsResult => {
  const scopeClusters = useOverviewScopeClusters(cluster);
  const [hubClusterName] = useHubClusterName();
  const pollOptions = allClusters ? { allClusters: true as const } : { cluster };
  const queryClusters = useMemo((): string[] | undefined => {
    if (cluster && cluster !== hubClusterName) {
      return [cluster];
    }
    if (allClusters && !isEmpty(scopeClusters)) {
      return scopeClusters;
    }
    return undefined;
  }, [allClusters, cluster, hubClusterName, scopeClusters]);

  const [usedCPU, usedCPULoaded] = useFleetPrometheusPoll({
    ...pollOptions,
    endpoint: PrometheusEndpoint.QUERY,
    query: buildQuery(CPU_USED_EXPR, groupBy, queryClusters),
  });

  const [totalCPU, totalCPULoaded] = useFleetPrometheusPoll({
    ...pollOptions,
    endpoint: PrometheusEndpoint.QUERY,
    query: buildQuery(CPU_TOTAL_EXPR, groupBy, queryClusters),
  });

  const [usedMemory, usedMemoryLoaded] = useFleetPrometheusPoll({
    ...pollOptions,
    endpoint: PrometheusEndpoint.QUERY,
    query: buildQuery(MEMORY_USED_EXPR, groupBy, queryClusters),
  });

  const [totalMemory, totalMemoryLoaded] = useFleetPrometheusPoll({
    ...pollOptions,
    endpoint: PrometheusEndpoint.QUERY,
    query: buildQuery(MEMORY_TOTAL_EXPR, groupBy, queryClusters),
  });

  const [usedStorage, usedStorageLoaded] = useFleetPrometheusPoll({
    ...pollOptions,
    endpoint: PrometheusEndpoint.QUERY,
    query: buildQuery(STORAGE_USED_EXPR, groupBy, queryClusters),
  });

  const [totalStorage, totalStorageLoaded] = useFleetPrometheusPoll({
    ...pollOptions,
    endpoint: PrometheusEndpoint.QUERY,
    query: buildQuery(STORAGE_TOTAL_EXPR, groupBy, queryClusters),
  });

  const loaded =
    usedCPULoaded &&
    totalCPULoaded &&
    usedMemoryLoaded &&
    totalMemoryLoaded &&
    usedStorageLoaded &&
    totalStorageLoaded;

  return { loaded, totalCPU, totalMemory, totalStorage, usedCPU, usedMemory, usedStorage };
};

export default useResourceUtilizationPolls;
