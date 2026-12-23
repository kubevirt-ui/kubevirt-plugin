import {
  CLUSTER_LIST_FILTER_TYPE,
  PROJECT_LIST_FILTER_TYPE,
} from '@kubevirt-utils/utils/constants';

import { areToolbarFiltersSyncedWithPathScope, getPathScopeFilters } from './utils';

describe('getPathScopeFilters', () => {
  it('should prefer the path scope over query filter values', () => {
    expect(
      getPathScopeFilters({
        cluster: 'cluster-a',
        clusterFilterValues: ['cluster-b'],
        namespace: 'project-a',
        projectFilterValues: ['project-b'],
      }),
    ).toEqual({
      [CLUSTER_LIST_FILTER_TYPE]: ['cluster-a'],
      [PROJECT_LIST_FILTER_TYPE]: ['project-a'],
    });
  });

  it('should use query filter values when the path is not scoped', () => {
    expect(
      getPathScopeFilters({
        cluster: undefined,
        clusterFilterValues: ['cluster-a', 'cluster-b'],
        namespace: undefined,
        projectFilterValues: ['project-a', 'project-b'],
      }),
    ).toEqual({
      [CLUSTER_LIST_FILTER_TYPE]: ['cluster-a', 'cluster-b'],
      [PROJECT_LIST_FILTER_TYPE]: ['project-a', 'project-b'],
    });
  });
});

describe('areToolbarFiltersSyncedWithPathScope', () => {
  it('should ignore filter order and unrelated toolbar filters', () => {
    expect(
      areToolbarFiltersSyncedWithPathScope({
        pathScopeFilters: {
          [CLUSTER_LIST_FILTER_TYPE]: ['cluster-a', 'cluster-b'],
          [PROJECT_LIST_FILTER_TYPE]: ['project-a'],
        },
        toolbarFilters: {
          [CLUSTER_LIST_FILTER_TYPE]: ['cluster-b', 'cluster-a'],
          name: ['test-vm'],
          [PROJECT_LIST_FILTER_TYPE]: ['project-a'],
          status: ['Running'],
        },
      }),
    ).toBe(true);
  });

  it('should detect a stale project filter after navigating to all namespaces', () => {
    expect(
      areToolbarFiltersSyncedWithPathScope({
        pathScopeFilters: {
          [CLUSTER_LIST_FILTER_TYPE]: [],
          [PROJECT_LIST_FILTER_TYPE]: [],
        },
        toolbarFilters: {
          [CLUSTER_LIST_FILTER_TYPE]: [],
          name: [],
          [PROJECT_LIST_FILTER_TYPE]: ['project-a'],
        },
      }),
    ).toBe(false);
  });
});
