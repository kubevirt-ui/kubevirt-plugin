import { type NavigateFunction } from 'react-router';

import type {
  KubevirtFilterState,
  OnSetFilters,
} from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import {
  type CLUSTER_LIST_FILTER_TYPE,
  type PROJECT_LIST_FILTER_TYPE,
} from '@kubevirt-utils/utils/constants';

export type PathScope = {
  cluster: string | undefined;
  namespace: string | undefined;
};

export type PathScopeFilters = Pick<
  KubevirtFilterState,
  typeof CLUSTER_LIST_FILTER_TYPE | typeof PROJECT_LIST_FILTER_TYPE
>;

export type GetPathScopeFiltersArgs = PathScope & {
  clusterFilterValues: string[];
  projectFilterValues: string[];
};

export type AreToolbarFiltersSyncedWithPathScopeArgs = {
  pathScopeFilters: PathScopeFilters;
  toolbarFilters: KubevirtFilterState;
};

export type UseFilterSyncArgs = {
  filters: KubevirtFilterState;
  onSetFilters: OnSetFilters;
};

export type GetFleetPathToolbarFiltersArgs = {
  namespace: string | undefined;
  searchParams: URLSearchParams;
};

export type SyncFleetToolbarFromQueryArgs = {
  namespace: string | undefined;
  onSetFilters: OnSetFilters;
  searchParams: URLSearchParams;
};

export type WidenUrlPathForToolbarFiltersResult = {
  scope: PathScope;
  shouldNavigate: boolean;
};

export type NavigateToWidenedVmListPathParams = {
  isACMPage: boolean;
  navigate: NavigateFunction;
  scope: PathScope;
  searchParams: URLSearchParams;
};

export type ListClusterProjectQueryFilters = {
  clusterFilterValues: string[];
  clusterProjectQueryKey: string;
  projectFilterValues: string[];
};

export type FilterSyncPrevState = {
  cluster: string | undefined;
  clusterProjectQueryKey: string | undefined;
  namespace: string | undefined;
};
