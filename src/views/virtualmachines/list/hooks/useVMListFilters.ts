import { useMemo } from 'react';

import { VirtualMachineModelGroupVersionKind } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { TREE_VIEW_FOLDERS } from '@kubevirt-utils/hooks/useFeatures/constants';
import { useFeatures } from '@kubevirt-utils/hooks/useFeatures/useFeatures';
import useIsWindowsSupportedArchitecture from '@kubevirt-utils/hooks/useIsWindowsSupportedArchitecture';
import useClusterFilter from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/filters/useClusterFilter';
import useProjectFilter from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/filters/useProjectFilter';
import { type KubevirtFilter } from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import useIsACMPage from '@multicluster/useIsACMPage';
import { useSignals } from '@preact/signals-react/runtime';
import useProjectsWithVMs from '@search/components/AdvancedSearchModal/hooks/useProjectsWithVMs';
import { useAccessibleResources } from '@virtualmachines/search/hooks/useAccessibleResources';
import { vmsSignal } from '@virtualmachines/tree/utils/signals';
import { type PVCMapper, type VMIMapper } from '@virtualmachines/utils/mappers';

import { getCPUFilter } from '../filters/getCPUFilter';
import { getDateCreatedFilter, getDateFromFilter, getDateToFilter } from '../filters/getDateFilter';
import { getDescriptionFilter } from '../filters/getDescriptionFilter';
import { getGroupFilter } from '../filters/getGroupFilter';
import { getGuestAgentFilter } from '../filters/getGuestAgentFilter';
import { getHWDevicesFilter } from '../filters/getHWDevicesFilter';
import { getIPFilter } from '../filters/getIPFilter';
import { getMemoryFilter } from '../filters/getMemoryFilter';
import { getNADsFilter } from '../filters/getNADsFilter';
import { getOSFilter } from '../filters/getOSFilter';
import { getPanicDetectionFilter } from '../filters/getPanicDetectionFilter';
import { getSchedulingFilter } from '../filters/getSchedulingFilter';
import { getStatusFilter } from '../filters/getStatusFilter';
import useArchitectureFilter from '../filters/useArchitectureFilter';
import useNodeFilter from '../filters/useNodeFilter';
import useOutdatedVirtioDriversFilter from '../filters/useOutdatedVirtioDriversFilter';
import useStorageClassFilter from '../filters/useStorageClassFilter';
import { filterVMsByClusterAndNamespace } from '../utils/utils';
import { useInstanceTypeMapper } from './useInstanceTypeMapper';

const useVMListFilters = (
  vmiMapper: VMIMapper,
  pvcMapper: PVCMapper,
): KubevirtFilter<V1VirtualMachine>[] => {
  useSignals();
  const { t } = useKubevirtTranslation();
  const isACMPage = useIsACMPage();
  const cluster = useClusterParam();
  const isWindowsSupported = useIsWindowsSupportedArchitecture();
  const { featureEnabled: treeViewFoldersEnabled } = useFeatures(TREE_VIEW_FOLDERS);

  const { resources: watchedVMs } = useAccessibleResources<V1VirtualMachine>({
    groupVersionKind: VirtualMachineModelGroupVersionKind,
    isWatchEnabled: !isACMPage,
  });
  const vms = isACMPage ? filterVMsByClusterAndNamespace(vmsSignal.value, '', cluster) : watchedVMs;
  const { instanceTypeMapper } = useInstanceTypeMapper();

  const projectsWithVMs = useProjectsWithVMs(vms);

  const clusterFilter = useClusterFilter();
  const projectFilter = useProjectFilter({ allowedProjects: projectsWithVMs });
  const nodeFilter = useNodeFilter(vmiMapper);
  const storageClassFilter = useStorageClassFilter(vms, pvcMapper);
  const architectureFilter = useArchitectureFilter(vms);
  const outdatedVirtioDriversFilter = useOutdatedVirtioDriversFilter();

  return useMemo(() => {
    const filters: KubevirtFilter<V1VirtualMachine>[] = [];

    if (isACMPage) {
      filters.push({
        ...clusterFilter,
        showAllBadge: true,
      });
    }

    if (treeViewFoldersEnabled) {
      filters.push(getGroupFilter(t));
    }

    filters.push(
      {
        ...projectFilter,
        showAllBadge: true,
      },
      getStatusFilter(t),
      getOSFilter(t, isWindowsSupported),
      storageClassFilter,
      getHWDevicesFilter(t),
      getSchedulingFilter(t),
      nodeFilter,
      getGuestAgentFilter(t),
      getPanicDetectionFilter(t),
      getDescriptionFilter(t),
      getCPUFilter(t, vmiMapper, instanceTypeMapper),
      getMemoryFilter(t, vmiMapper, instanceTypeMapper),
      getDateCreatedFilter(t),
      getDateFromFilter(t),
      getDateToFilter(t),
      architectureFilter,
      getIPFilter(t, vmiMapper),
      getNADsFilter(t),
      outdatedVirtioDriversFilter,
    );

    return filters;
  }, [
    t,
    isACMPage,
    isWindowsSupported,
    treeViewFoldersEnabled,
    clusterFilter,
    projectFilter,
    storageClassFilter,
    nodeFilter,
    vmiMapper,
    instanceTypeMapper,
    architectureFilter,
    outdatedVirtioDriversFilter,
  ]);
};

export default useVMListFilters;
