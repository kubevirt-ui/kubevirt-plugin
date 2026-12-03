import { renderHook } from '@testing-library/react';

import useProxyCclmEligibility from './useProxyCclmEligibility';

jest.mock('@multicluster/hooks/useK8sListData', () => ({
  __esModule: true,
  default: () => [
    [
      {
        metadata: {
          labels: { 'acm/proxy-cclm': 'true' },
          name: 'labeled-source',
        },
      },
      {
        metadata: {
          labels: { 'acm/proxy-cclm': 'true' },
          name: 'labeled-target',
        },
      },
      {
        metadata: {
          name: 'unlabeled-cluster',
        },
      },
    ],
    true,
    null,
  ],
}));

describe('useProxyCclmEligibility', () => {
  it('requires CA exchange only when both clusters are proxy-CCLM eligible', () => {
    const { result } = renderHook(() =>
      useProxyCclmEligibility('labeled-source', 'labeled-target'),
    );

    expect(result.current.isCaExchangeRequired).toBe(true);
    expect(result.current.isSourceProxyCclmEnabled).toBe(true);
    expect(result.current.isTargetProxyCclmEnabled).toBe(true);
  });

  it('does not require CA exchange when the source cluster is not eligible', () => {
    const { result } = renderHook(() =>
      useProxyCclmEligibility('unlabeled-cluster', 'labeled-target'),
    );

    expect(result.current.isCaExchangeRequired).toBe(false);
    expect(result.current.isSourceProxyCclmEnabled).toBe(false);
    expect(result.current.isTargetProxyCclmEnabled).toBe(true);
  });

  it('does not require CA exchange when the target cluster is not eligible', () => {
    const { result } = renderHook(() =>
      useProxyCclmEligibility('labeled-source', 'unlabeled-cluster'),
    );

    expect(result.current.isCaExchangeRequired).toBe(false);
    expect(result.current.isSourceProxyCclmEnabled).toBe(true);
    expect(result.current.isTargetProxyCclmEnabled).toBe(false);
  });
});
