import { useMemo } from 'react';

import { ALL_CLUSTERS_KEY } from '@kubevirt-utils/hooks/constants';
import useQuery from '@kubevirt-utils/hooks/useQuery';
import type { VM_STATUS } from '@kubevirt-utils/resources/vm/utils/vmStatus';
import useActiveClusterParam from '@multicluster/hooks/useActiveClusterParam';
import { getACMVMListURL, getVMListURL } from '@multicluster/urls/vmUrls';
import useIsACMPage from '@multicluster/useIsACMPage';
import { VM_LIST_TAB_PARAM, VM_LIST_TAB_VMS } from '@virtualmachines/navigator/constants';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';

import { type ERROR } from '../utils/constants';

const useVMStatusesPath = (
  namespace: string,
  statusArray: (typeof ERROR | VM_STATUS)[],
  enabledClusters?: string[],
): string => {
  const query = useQuery();
  const cluster = useActiveClusterParam();
  const isACMPage = useIsACMPage();

  return useMemo(() => {
    const newQuery = new URLSearchParams(query);
    newQuery.delete(VirtualMachineRowFilterType.Status);
    for (const statusItem of statusArray)
      newQuery.append(VirtualMachineRowFilterType.Status, statusItem);
    newQuery.set(VM_LIST_TAB_PARAM, VM_LIST_TAB_VMS);

    // Add cluster filter when viewing all clusters and some clusters are disabled
    if (isACMPage && cluster === ALL_CLUSTERS_KEY && enabledClusters?.length) {
      for (const clusterItem of enabledClusters)
        newQuery.append(VirtualMachineRowFilterType.Cluster, clusterItem);
    }

    const path = isACMPage ? getACMVMListURL(cluster, namespace) : getVMListURL(null, namespace);

    return `${path}?${newQuery.toString()}`;
  }, [query, statusArray, isACMPage, cluster, namespace, enabledClusters]);
};

export default useVMStatusesPath;
