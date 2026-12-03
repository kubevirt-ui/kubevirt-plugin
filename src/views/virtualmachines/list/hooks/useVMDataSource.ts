import { useMemo } from 'react';

import { VirtualMachineModelGroupVersionKind } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import useIsACMPage from '@multicluster/useIsACMPage';
import { useSignals } from '@preact/signals-react/runtime';
import useOverviewScopeClusters from '@virtualmachines/list/components/OverviewTab/hooks/useOverviewScopeClusters';
import { filterVMsByClusterAndNamespace } from '@virtualmachines/list/utils/utils';
import { useAccessibleResources } from '@virtualmachines/search/hooks/useAccessibleResources';
import useVMSearchQueries from '@virtualmachines/search/hooks/useVMSearchQueries';
import useFleetVMInventory from '@virtualmachines/tree/hooks/useFleetVMInventory';
import { isHardInventoryError } from '@virtualmachines/tree/utils/isHardInventoryError';

import { VM_FILTER_OPTIONS } from '../utils/constants';

type VMDataSourceResult = {
  error?: Error;
  isSoftError: boolean;
  refresh?: () => void;
  vms: V1VirtualMachine[];
  vmsLoaded: boolean;
};

export const useVMDataSource = (namespace?: string, routeCluster?: string): VMDataSourceResult => {
  useSignals();
  const isACMPage = useIsACMPage();
  const searchQueries = useVMSearchQueries();
  const scopeClusters = useOverviewScopeClusters(routeCluster);
  const fleetInventory = useFleetVMInventory(namespace);

  const {
    loaded: vmsLoaded,
    loadError,
    resources: vms,
  } = useAccessibleResources<V1VirtualMachine>({
    clusters: scopeClusters,
    filterOptions: VM_FILTER_OPTIONS,
    groupVersionKind: VirtualMachineModelGroupVersionKind,
    isWatchEnabled: !isACMPage,
    namespace,
    searchQueries: searchQueries?.vmQueries,
  });

  const scopedFleetVMs = useMemo(
    () => filterVMsByClusterAndNamespace(fleetInventory.vms, namespace, undefined, scopeClusters),
    [fleetInventory.vms, namespace, scopeClusters],
  );

  if (isACMPage) {
    const { error, loaded, refresh } = fleetInventory;
    const isSoftError = Boolean(error && !isHardInventoryError(error));

    return {
      error,
      isSoftError,
      refresh,
      vms: scopedFleetVMs,
      vmsLoaded: loaded,
    };
  }

  return {
    error: loadError,
    isSoftError: false,
    vms,
    vmsLoaded,
  };
};
