import { modelToGroupVersionKind, ProjectModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import useDeepCompareMemoize from '@kubevirt-utils/hooks/useDeepCompareMemoize/useDeepCompareMemoize';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import useManagedClusterConsoleURLs from '@multicluster/hooks/useManagedClusterConsoleURLs';
import type { K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

import { type UseAllowedNamespacesResult } from './types';
import useFetchAllowedNamespaces from './useFetchAllowedNamespaces';

export type { UseAllowedNamespacesResult };

const useAllowedNamespaces = (
  accessReview: FleetAccessReviewResourceAttributes | null,
  cluster?: string,
): UseAllowedNamespacesResult => {
  const accessReviewMemoized = useDeepCompareMemoize(accessReview);
  const watchCluster = accessReviewMemoized?.cluster ?? cluster;
  const { isSpokeCluster, loaded: managedClustersLoaded } = useManagedClusterConsoleURLs(
    accessReviewMemoized?.cluster,
  );

  const [namespaces, namespacesLoaded, namespacesWatchError] = useK8sWatchData<K8sResourceCommon[]>(
    {
      cluster: watchCluster,
      groupVersionKind: modelToGroupVersionKind(ProjectModel),
      isList: true,
      namespaced: false,
    },
  );

  const useAllowedNamespacesApi =
    Boolean(accessReviewMemoized) && managedClustersLoaded && !isSpokeCluster;
  const { data, error, loaded } = useFetchAllowedNamespaces(
    useAllowedNamespacesApi ? accessReviewMemoized : null,
  );

  const namespacesError = namespacesWatchError ?? (useAllowedNamespacesApi ? error : null);

  if (!useAllowedNamespacesApi) {
    return { namespaces, namespacesError, namespacesLoaded };
  }

  // API is enabled: never fail open to the unfiltered watch list.
  if (error || !loaded || !data) {
    return {
      namespaces: error ? [] : undefined,
      namespacesError,
      namespacesLoaded: Boolean(error),
    };
  }

  const allowedNamespaces = new Set(data.allowedNamespaces ?? []);

  return {
    namespaces: (namespaces ?? []).filter((namespace) => allowedNamespaces.has(getName(namespace))),
    namespacesError,
    namespacesLoaded: loaded && namespacesLoaded,
  };
};

export default useAllowedNamespaces;
