import { useMemo } from 'react';

import { useIsAdmin } from '@kubevirt-utils/hooks/useIsAdmin';
import { type KubevirtDataPodFilters } from '@kubevirt-utils/hooks/useKubevirtDataPod/types';
import useKubevirtWatchResource from '@kubevirt-utils/hooks/useKubevirtWatchResource/useKubevirtWatchResource';
import useProjects from '@kubevirt-utils/hooks/useProjects';
import { isSystemNamespace } from '@kubevirt-utils/resources/namespace/helper';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import useIsACMPage from '@multicluster/useIsACMPage';
import {
  type K8sGroupVersionKind,
  type Selector,
  useK8sWatchResources,
} from '@openshift-console/dynamic-plugin-sdk';
import { type AdvancedSearchFilter } from '@stolostron/multicluster-sdk';
import { getSearchQueries } from '@virtualmachines/search/utils';
import { useAllowedNamespacesForResource } from '@virtualmachines/tree/hooks/useAllowedNamespacesForResource';
import { OBJECTS_FETCHING_LIMIT } from '@virtualmachines/utils/constants';

type UseAccessibleResourcesArgs = {
  clusters?: string[];
  fieldSelector?: string;
  filterOptions?: KubevirtDataPodFilters;
  groupVersionKind: K8sGroupVersionKind;
  namespace?: string;
  onlyUserProjects?: boolean;
  searchQueries?: AdvancedSearchFilter;
  selector?: Selector;
  watchNamespaces?: string[];
};

type UseAccessibleResourcesReturn<T> = {
  loaded: boolean;
  loadError?: Error;
  resources: T[];
};

const toResourcePlural = (kind: string): string => `${kind.toLowerCase()}s`;

export const useAccessibleResources = <T>({
  clusters,
  fieldSelector,
  filterOptions,
  groupVersionKind,
  namespace,
  onlyUserProjects,
  searchQueries,
  selector,
  watchNamespaces,
}: UseAccessibleResourcesArgs): UseAccessibleResourcesReturn<T> => {
  const isAdmin = useIsAdmin();
  const isACMPage = useIsACMPage();
  const cluster = useClusterParam();
  const [projectNames, projectNamesLoaded, projectNamesError] = useProjects();

  const clusterToWatch = useMemo(() => {
    if (clusters?.length === 1) return clusters[0];
    return clusters ? undefined : cluster;
  }, [clusters, cluster]);

  const candidateNamespaces = useMemo(() => {
    if (watchNamespaces) return watchNamespaces;
    // Single-namespace views should not open watches for every visible project.
    if (namespace) return [namespace];
    if (!onlyUserProjects || !projectNames) return projectNames ?? [];
    return projectNames.filter((ns) => !isSystemNamespace(ns));
  }, [namespace, onlyUserProjects, projectNames, watchNamespaces]);

  const namespacesReady = Boolean(namespace) || projectNamesLoaded;
  const loadPerNamespace = !isACMPage && namespacesReady && !isAdmin;

  const { allowedNamespaces, loading: accessReviewsLoading } = useAllowedNamespacesForResource(
    loadPerNamespace,
    candidateNamespaces,
    {
      group: groupVersionKind.group,
      resource: toResourcePlural(groupVersionKind.kind),
    },
  );

  const shouldFetchClusterWide = isAdmin || isACMPage;
  const [allResources, allResourcesLoaded, allResourcesLoadError] = useKubevirtWatchResource<T[]>(
    shouldFetchClusterWide
      ? {
          cluster: clusterToWatch,
          fieldSelector,
          groupVersionKind,
          isList: true,
          limit: OBJECTS_FETCHING_LIMIT,
          namespace,
          namespaced: Boolean(namespace),
          selector,
        }
      : null,
    filterOptions,
    getSearchQueries(searchQueries, clusters),
  );

  const allowedResources = useK8sWatchResources<{ [key: string]: T[] }>(
    Object.fromEntries(
      loadPerNamespace
        ? allowedNamespaces.map((ns) => [
            ns,
            {
              fieldSelector,
              groupVersionKind,
              isList: true,
              namespace: ns,
              selector,
            },
          ])
        : [],
    ),
  );

  const resources = useMemo(() => {
    const watched = loadPerNamespace
      ? Object.values(allowedResources).flatMap((resource) => resource.data || [])
      : allResources;
    return watched || [];
  }, [allResources, allowedResources, loadPerNamespace]);

  const loaded = shouldFetchClusterWide
    ? allResourcesLoaded || !!allResourcesLoadError
    : namespacesReady &&
      !accessReviewsLoading &&
      (isEmpty(allowedResources) ||
        Object.values(allowedResources).some((resource) => resource.loaded || resource.loadError));

  const loadError = shouldFetchClusterWide ? allResourcesLoadError : projectNamesError;

  return { loaded, loadError, resources };
};
