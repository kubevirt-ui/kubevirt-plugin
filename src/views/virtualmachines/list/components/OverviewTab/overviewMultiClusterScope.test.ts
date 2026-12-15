import { type V1beta1Plan } from '@forklift-ui/types';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { METRICS } from '@kubevirt-utils/components/Charts/MetricChartUtils/constants';
import {
  getFilteredPerClusterQuery,
  getTopClusterRankingQuery,
} from '@kubevirt-utils/components/Charts/MetricChartUtils/metricQueries';
import { KUBEVIRT } from '@kubevirt-utils/constants/constants';
import { OPERATOR_LABEL_KEY } from '@kubevirt-utils/constants/prometheus';
import useAlerts from '@kubevirt-utils/hooks/useAlerts/useAlerts';
import useSelectedRowFilterClusters from '@kubevirt-utils/hooks/useSelectedRowFilterClusters';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import useKubevirtSearchPoll from '@multicluster/hooks/useKubevirtSearchPoll';
import useIsACMPage from '@multicluster/useIsACMPage';
import { type Alert, PrometheusEndpoint } from '@openshift-console/dynamic-plugin-sdk';
import { useFleetPrometheusPoll } from '@stolostron/multicluster-sdk';
import { renderHook } from '@testing-library/react';
import {
  filterVMsByClusterAndNamespace,
  getClustersWithVMsCount,
} from '@virtualmachines/list/utils/utils';
import useFleetVMInventory from '@virtualmachines/tree/hooks/useFleetVMInventory';

import useOverviewScopeClusters from './hooks/useOverviewScopeClusters';
import useOverviewVMData from './hooks/useOverviewVMData';
import { TOP_N } from './widgets/ClusterStatusWidget/hooks/clusterMetricConstants';
import useAllClustersWorkerNodes from './widgets/ClusterStatusWidget/hooks/useAllClustersWorkerNodes';
import useResourceUtilizationPolls from './widgets/ClusterStatusWidget/hooks/useResourceUtilizationPolls';
import {
  filterCrossClusterPlansByScope,
  isCrossClusterPlanInScope,
} from './widgets/MigrationsWidget/utils/filterCrossClusterPlansByScope';
import {
  useTopClusterNames,
  useTopClustersChartData,
} from './widgets/ResourceAllocationWidget/hooks/useTopClustersChartData';
import useVMAlerts from './widgets/VirtualMachinesHealthWidget/hooks/useVMAlerts';

jest.mock('@openshift-console/dynamic-plugin-sdk', () => {
  const actual = jest.requireActual('@openshift-console/dynamic-plugin-sdk');
  return {
    ...actual,
    AlertSeverity: { Critical: 'critical', Info: 'info', Warning: 'warning' },
    AlertStates: { Firing: 'firing', Pending: 'pending', Silenced: 'silenced' },
  };
});
jest.mock('@kubevirt-utils/hooks/useSelectedRowFilterClusters', () => jest.fn());
jest.mock('@kubevirt-utils/hooks/useNamespaceParam', () => jest.fn(() => 'default'));
jest.mock('@kubevirt-utils/hooks/useAlerts/useAlerts', () => jest.fn());
jest.mock('@multicluster/hooks/useClusterParam', () => jest.fn(() => undefined));
jest.mock('@multicluster/hooks/useKubevirtSearchPoll', () =>
  jest.fn(() => [[], true, undefined, jest.fn()]),
);
jest.mock('@multicluster/useIsACMPage', () => jest.fn());
jest.mock('@virtualmachines/tree/hooks/useFleetVMInventory', () => jest.fn());
jest.mock('@virtualmachines/search/hooks/useAccessibleResources', () => ({
  useAccessibleResources: jest.fn(() => ({ loaded: true, loadError: undefined, resources: [] })),
}));
jest.mock('@stolostron/multicluster-sdk', () => ({
  useFleetPrometheusPoll: jest.fn(() => [undefined, true, undefined]),
  useHubClusterName: jest.fn(() => ['hub', true, undefined]),
}));

const mockUseSelectedRowFilterClusters = jest.mocked(useSelectedRowFilterClusters);
const mockUseKubevirtSearchPoll = jest.mocked(useKubevirtSearchPoll);
const mockUseFleetPrometheusPoll = jest.mocked(useFleetPrometheusPoll);
const mockUseIsACMPage = jest.mocked(useIsACMPage);
const mockUseFleetVMInventory = jest.mocked(useFleetVMInventory);
const mockUseAlerts = jest.mocked(useAlerts);
const mockUseClusterParam = jest.mocked(useClusterParam);

const createFleetVM = (name: string, cluster: string): V1VirtualMachine =>
  ({
    apiVersion: 'kubevirt.io/v1',
    cluster,
    kind: 'VirtualMachine',
    metadata: { name, namespace: 'default' },
  }) as V1VirtualMachine;

const fleetVMs = [
  createFleetVM('vm-a', 'cluster-a'),
  createFleetVM('vm-b', 'cluster-b'),
  createFleetVM('vm-c', 'cluster-c'),
];

const createKubeVirtAlert = (cluster: string, vmName: string): Alert =>
  ({
    labels: {
      cluster,
      name: vmName,
      namespace: 'default',
      [OPERATOR_LABEL_KEY]: KUBEVIRT,
      severity: 'warning',
    },
    state: 'firing',
  }) as unknown as Alert;

const fleetAlerts = [
  createKubeVirtAlert('cluster-a', 'vm-a'),
  createKubeVirtAlert('cluster-b', 'vm-b'),
  createKubeVirtAlert('cluster-c', 'vm-c'),
];

const createMigrationPlan = (
  name: string,
  sourceCluster: string,
  targetCluster: string,
): V1beta1Plan =>
  ({
    metadata: { name },
    spec: {
      provider: {
        destination: { name: `${targetCluster}-mtv` },
        source: { name: `${sourceCluster}-mtv` },
      },
    },
  }) as V1beta1Plan;

const fleetMigrationPlans = [
  createMigrationPlan('a-to-b', 'cluster-a', 'cluster-b'),
  createMigrationPlan('b-to-c', 'cluster-b', 'cluster-c'),
  createMigrationPlan('d-to-e', 'cluster-d', 'cluster-e'),
];

describe('Overview tab multi-cluster scope', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseSelectedRowFilterClusters.mockReturnValue([]);
    mockUseClusterParam.mockReturnValue(undefined);
    mockUseKubevirtSearchPoll.mockReturnValue([[], true, undefined, jest.fn()]);
    mockUseFleetPrometheusPoll.mockReturnValue([undefined, true, undefined]);
    mockUseIsACMPage.mockReturnValue(true);
    mockUseFleetVMInventory.mockReturnValue({
      error: undefined,
      hasInventory: true,
      isStale: false,
      loaded: true,
      refresh: jest.fn(),
      vms: fleetVMs,
    });
    mockUseAlerts.mockReturnValue({
      alerts: fleetAlerts,
      error: undefined,
      loaded: true,
    });
  });

  describe('Cluster status', () => {
    it('scopes VM summaries, worker-node search, and utilization queries to selected clusters', () => {
      mockUseSelectedRowFilterClusters.mockReturnValue(['cluster-a', 'cluster-b']);
      const scopeClusters = renderHook(() => useOverviewScopeClusters(undefined)).result.current;

      const scopedVms = filterVMsByClusterAndNamespace(
        fleetVMs,
        undefined,
        undefined,
        scopeClusters,
      );
      expect(getClustersWithVMsCount(scopedVms)).toBe(2);
      expect(scopedVms.some((vm) => vm.cluster === 'cluster-c')).toBe(false);

      renderHook(() => useAllClustersWorkerNodes());
      expect(mockUseKubevirtSearchPoll).toHaveBeenCalledWith(
        expect.objectContaining({ isList: true }),
        [{ property: 'cluster', values: ['cluster-a', 'cluster-b'] }],
      );

      renderHook(() => useResourceUtilizationPolls({ allClusters: true }));
      const utilizationQuery = mockUseFleetPrometheusPoll.mock.calls[0]?.[0]?.query as string;
      expect(utilizationQuery).toContain('cluster=~"cluster-a|cluster-b"');
      expect(utilizationQuery).not.toContain('cluster-c');
    });
  });

  describe('Virtual machine health', () => {
    it('scopes overview VM inventory and alert counts to selected clusters', () => {
      mockUseSelectedRowFilterClusters.mockReturnValue(['cluster-a', 'cluster-b']);

      const { result: overviewVMs } = renderHook(() => useOverviewVMData(undefined, undefined));
      expect(overviewVMs.current.vms.map((vm) => vm.metadata?.name)).toEqual(['vm-a', 'vm-b']);
      expect(overviewVMs.current.vms.some((vm) => vm.cluster === 'cluster-c')).toBe(false);

      const scopedVmNames = overviewVMs.current.vms.map((vm) => vm.metadata?.name ?? '');
      const { result: vmAlerts } = renderHook(() => useVMAlerts(scopedVmNames));
      expect(vmAlerts.current.warning).toBe(2);

      const scopedAlerts = fleetAlerts.filter((alert) =>
        ['cluster-a', 'cluster-b'].includes(alert.labels?.cluster ?? ''),
      );
      expect(scopedAlerts).toHaveLength(2);
      expect(scopedAlerts.some((alert) => alert.labels?.cluster === 'cluster-c')).toBe(false);
    });
  });

  describe('Migration statuses', () => {
    it('scopes cross-cluster MTV plans to selected clusters and drops out-of-scope plans', () => {
      mockUseSelectedRowFilterClusters.mockReturnValue(['cluster-a', 'cluster-b']);
      const scopeClusters = renderHook(() => useOverviewScopeClusters(undefined)).result.current;

      const scopedPlans = filterCrossClusterPlansByScope(fleetMigrationPlans, scopeClusters);

      expect(scopedPlans.map((plan) => plan.metadata?.name)).toEqual(['a-to-b', 'b-to-c']);
      expect(scopedPlans.some((plan) => plan.metadata?.name === 'd-to-e')).toBe(false);
      expect(
        isCrossClusterPlanInScope(
          createMigrationPlan('d-to-e', 'cluster-d', 'cluster-e'),
          scopeClusters,
        ),
      ).toBe(false);
      expect(
        isCrossClusterPlanInScope(
          createMigrationPlan('a-to-b', 'cluster-a', 'cluster-b'),
          scopeClusters,
        ),
      ).toBe(true);
    });
  });

  describe('Virtualization resource allocation and consumption', () => {
    it('scopes top-cluster ranking and per-cluster chart queries to selected clusters', () => {
      mockUseSelectedRowFilterClusters.mockReturnValue(['cluster-a', 'cluster-b']);
      const scopeClusters = renderHook(() => useOverviewScopeClusters(undefined)).result.current;
      const scopedTopK = Math.min(TOP_N, scopeClusters?.length ?? 0);

      const rankingQuery = getTopClusterRankingQuery(METRICS.MEMORY, scopedTopK, scopeClusters);
      expect(rankingQuery).toContain(`topk(${scopedTopK},`);
      expect(rankingQuery).toContain('cluster=~"cluster-a|cluster-b"');
      expect(rankingQuery).not.toContain('cluster-c');

      renderHook(() => useTopClusterNames(METRICS.MEMORY));
      const rankingPollQuery = mockUseFleetPrometheusPoll.mock.calls.at(-1)?.[0]?.query as string;
      expect(rankingPollQuery).toBe(rankingQuery);

      const scopedClusterNames = ['cluster-a', 'cluster-b'];
      const chartQuery = getFilteredPerClusterQuery(METRICS.MEMORY, scopedClusterNames);
      expect(chartQuery).toContain('cluster=~"cluster-a|cluster-b"');

      renderHook(() => useTopClustersChartData(METRICS.MEMORY, scopedClusterNames));
      const chartPoll = mockUseFleetPrometheusPoll.mock.calls.at(-1)?.[0];
      expect(chartPoll?.query).toBe(chartQuery);
      expect(chartPoll?.endpoint).toBe(PrometheusEndpoint.QUERY_RANGE);
      expect(chartPoll?.query).not.toContain('cluster-c');
    });
  });
});
