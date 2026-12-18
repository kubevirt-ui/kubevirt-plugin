import { useMemo } from 'react';

import useSelectedRowFilterClusters from '@kubevirt-utils/hooks/useSelectedRowFilterClusters';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';

/**
 * Fleet scope for Overview data: route `/cluster/:name` wins, else URL `?cluster=` values, else full fleet.
 */
const useOverviewScopeClusters = (urlClusterParam?: string): string[] | undefined => {
  const selectedClusters = useSelectedRowFilterClusters();

  return useMemo(() => {
    if (urlClusterParam) {
      return [urlClusterParam];
    }
    return isEmpty(selectedClusters) ? undefined : selectedClusters;
  }, [urlClusterParam, selectedClusters]);
};

export default useOverviewScopeClusters;
