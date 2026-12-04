import { useCallback } from 'react';

import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { ManagedClusterModel } from '@multicluster/constants';
import useK8sListData from '@multicluster/hooks/useK8sListData';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

import { PROXY_CCLM_LABEL_KEY } from '../constants';

type ManagedClusterResource = K8sResourceCommon & {
  metadata?: {
    labels?: Record<string, string>;
    name?: string;
  };
};

type UseProxyCclmEligibility = {
  isCaExchangeRequired: boolean;
  isProxyCclmEnabled: (clusterName: string) => boolean;
  isSourceProxyCclmEnabled: boolean;
  isTargetProxyCclmEnabled: boolean;
};

const useProxyCclmEligibility = (
  sourceCluster: string,
  targetCluster: string,
): UseProxyCclmEligibility => {
  const [managedClusters] = useK8sListData<ManagedClusterResource>({
    model: ManagedClusterModel,
  }) as [ManagedClusterResource[], boolean, Error | undefined];

  const isProxyCclmEnabled = useCallback(
    (clusterName: string): boolean =>
      managedClusters?.some(
        (managedCluster) =>
          getName(managedCluster) === clusterName &&
          managedCluster?.metadata?.labels?.[PROXY_CCLM_LABEL_KEY] === 'true',
      ) ?? false,
    [managedClusters],
  );

  const isSourceProxyCclmEnabled = isProxyCclmEnabled(sourceCluster);
  const isTargetProxyCclmEnabled = isProxyCclmEnabled(targetCluster);

  return {
    isCaExchangeRequired: isSourceProxyCclmEnabled && isTargetProxyCclmEnabled,
    isProxyCclmEnabled,
    isSourceProxyCclmEnabled,
    isTargetProxyCclmEnabled,
  };
};

export default useProxyCclmEligibility;
