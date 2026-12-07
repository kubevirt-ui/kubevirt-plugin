import { useCallback, useMemo } from 'react';

import { type V1beta1Provider } from '@forklift-ui/types';
import { type EnhancedSelectOptionProps } from '@kubevirt-utils/components/FilterSelect/utils/types';
import { type ConvertAnyToK8sApiError } from '@kubevirt-utils/errors/errorTypes';
import useProjects from '@kubevirt-utils/hooks/useProjects';
import { modelToGroupVersionKind, ProjectModel } from '@kubevirt-utils/models';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { ManagedClusterModel } from '@multicluster/constants';
import useK8sListData from '@multicluster/hooks/useK8sListData';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { useFleetClusterNames } from '@stolostron/multicluster-sdk';

import { PROXY_CCLM_LABEL_KEY } from '../constants';
import { getClusterFromProvider, getProviderByClusterName } from '../providerUtils';

import useProviders from './useProviders';
import { getSelectableOptions } from './utils';

type ManagedClusterResource = K8sResourceCommon & {
  metadata?: {
    labels?: Record<string, string>;
    name?: string;
  };
};

type UseClustersAndProjects = (
  sourceCluster: string,
  selectedClusterTarget: string,
) => {
  clustersError: Error | undefined;
  clustersLoaded: boolean;
  clustersOptions: EnhancedSelectOptionProps[];
  getProviderFromClusterName: (clusterName: string) => V1beta1Provider | undefined;
  isProxyCclmEnabled: (clusterName: string) => boolean;
  managedClusters: ManagedClusterResource[];
  projectOptions: EnhancedSelectOptionProps[];
  projectsError: Error | undefined;
  projectsLoaded: boolean;
  providers: V1beta1Provider[];
};

const useClustersAndProjects: UseClustersAndProjects = (sourceCluster, selectedClusterTarget) => {
  const [clusterNames, clustersLoaded, clustersError] =
    useFleetClusterNames() as ConvertAnyToK8sApiError<ReturnType<typeof useFleetClusterNames>>;
  const [managedClusters, managedClustersLoaded, managedClustersError] =
    useK8sListData<ManagedClusterResource>({
      model: ManagedClusterModel,
    }) as [ManagedClusterResource[], boolean, Error | undefined];
  const [providers, providersLoaded, providersError] = useProviders();

  const isProxyCclmEnabled = useCallback(
    (clusterName: string) =>
      managedClusters?.some(
        (managedCluster) =>
          getName(managedCluster) === clusterName &&
          managedCluster?.metadata?.labels?.[PROXY_CCLM_LABEL_KEY] === 'true',
      ) ?? false,
    [managedClusters],
  );

  const selectableClusters = useMemo(
    () =>
      clusterNames?.filter(
        (clusterName) => clusterName !== sourceCluster && isProxyCclmEnabled(clusterName),
      ),
    [clusterNames, isProxyCclmEnabled, sourceCluster],
  );

  const enabledClusters = useMemo(
    () =>
      providers
        ?.map((provider) => getName(provider))
        .filter((name): name is string => !!name)
        .map((name) => getClusterFromProvider(name)),
    [providers],
  );

  const clustersOptions = getSelectableOptions(
    selectableClusters,
    modelToGroupVersionKind(ManagedClusterModel),
    enabledClusters,
  );

  const [projects, projectsLoaded, projectsError] = useProjects(selectedClusterTarget);
  const projectOptions = getSelectableOptions(projects, modelToGroupVersionKind(ProjectModel));

  const getProviderFromClusterName = useCallback(
    (clusterName: string): V1beta1Provider | undefined =>
      getProviderByClusterName(clusterName, providers),
    [providers],
  );

  return {
    clustersError: (clustersError ?? managedClustersError ?? providersError) as Error | undefined,
    clustersLoaded: clustersLoaded && managedClustersLoaded && providersLoaded,
    clustersOptions,
    getProviderFromClusterName,
    isProxyCclmEnabled,
    managedClusters,
    projectOptions,
    projectsError,
    projectsLoaded,
    providers,
  };
};

export default useClustersAndProjects;
