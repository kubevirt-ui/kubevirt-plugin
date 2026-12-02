import { useMemo } from 'react';

import { VirtualMachineModelGroupVersionKind } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import useIsACMPage from '@multicluster/useIsACMPage';
import { filterVMsByClusterAndNamespace } from '@virtualmachines/list/utils/utils';
import { useAccessibleResources } from '@virtualmachines/search/hooks/useAccessibleResources';
import useFleetVMInventory from '@virtualmachines/tree/hooks/useFleetVMInventory';
import { isHardInventoryError } from '@virtualmachines/tree/utils/isHardInventoryError';

import useOverviewScopeClusters from './useOverviewScopeClusters';

type OverviewVMData = {
  error?: Error;
  isSoftError: boolean;
  refresh?: () => void;
  vms: V1VirtualMachine[];
  vmsLoaded: boolean;
};

const useOverviewVMData = (namespace?: string, routeCluster?: string): OverviewVMData => {
  const isACMPage = useIsACMPage();
  const scopeClusters = useOverviewScopeClusters(routeCluster);
  const fleetInventory = useFleetVMInventory(namespace);

  const {
    loaded: vmsLoaded,
    loadError,
    resources: vms,
  } = useAccessibleResources<V1VirtualMachine>({
    clusters: scopeClusters,
    groupVersionKind: VirtualMachineModelGroupVersionKind,
    isWatchEnabled: !isACMPage,
    namespace,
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

export default useOverviewVMData;
