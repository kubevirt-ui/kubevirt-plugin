import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import useIsACMPage from '@multicluster/useIsACMPage';

import useClusterParam from './useClusterParam';

const useIsAllClustersPage = (): boolean => {
  const cluster = useClusterParam();
  const isACMPage = useIsACMPage();

  return isACMPage && isEmpty(cluster);
};

export default useIsAllClustersPage;
