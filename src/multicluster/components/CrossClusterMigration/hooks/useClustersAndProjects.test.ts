import { renderHook } from '@testing-library/react';

import useClustersAndProjects from './useClustersAndProjects';

jest.mock('@stolostron/multicluster-sdk', () => ({
  useFleetClusterNames: () => [
    ['source-cluster', 'eligible-target', 'ineligible-target'],
    true,
    null,
  ],
}));

jest.mock('@multicluster/hooks/useK8sListData', () => ({
  __esModule: true,
  default: () => [
    [
      {
        metadata: {
          labels: { 'acm/proxy-cclm': 'true' },
          name: 'source-cluster',
        },
      },
      {
        metadata: {
          labels: { 'acm/proxy-cclm': 'true' },
          name: 'eligible-target',
        },
      },
      {
        metadata: {
          labels: { 'acm/proxy-cclm': 'false' },
          name: 'ineligible-target',
        },
      },
    ],
    true,
    null,
  ],
}));

jest.mock('@kubevirt-utils/hooks/useProjects', () => ({
  __esModule: true,
  default: () => [[], true, null],
}));

jest.mock('./useProviders', () => ({
  __esModule: true,
  default: () => [
    [
      {
        metadata: { name: 'eligible-target-mtv', namespace: 'mtv-integrations' },
      },
    ],
    true,
    null,
  ],
}));

describe('useClustersAndProjects', () => {
  it('filters source and clusters without the proxy-cclm label', () => {
    const { result } = renderHook(() =>
      useClustersAndProjects('source-cluster', 'eligible-target'),
    );

    expect(result.current.isProxyCclmEnabled('source-cluster')).toBe(true);
    expect(result.current.isProxyCclmEnabled('eligible-target')).toBe(true);
    expect(result.current.isProxyCclmEnabled('ineligible-target')).toBe(false);
    expect(result.current.clustersOptions).toHaveLength(1);
    expect(result.current.clustersOptions[0]).toMatchObject({
      isDisabled: false,
      value: 'eligible-target',
    });
  });
});
