import useProjectResources from '@kubevirt-utils/hooks/useProjectResources';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { renderHook } from '@testing-library/react';

import useProjects from './useProjects';

jest.mock('@kubevirt-utils/hooks/useProjectResources', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const mockUseProjectResources = useProjectResources as jest.MockedFunction<
  typeof useProjectResources
>;

const project = (name: string): K8sResourceCommon => ({ metadata: { name } });

describe('useProjects', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns sorted project names from the watched project resources', () => {
    mockUseProjectResources.mockReturnValue([[project('zeta'), project('alpha')], true, undefined]);

    const { result } = renderHook(() => useProjects('target-cluster'));

    expect(result.current).toEqual([['alpha', 'zeta'], true, undefined]);
  });

  it('returns the watch error', () => {
    const error = new Error('Unable to load projects');
    mockUseProjectResources.mockReturnValue([[], true, error]);

    const { result } = renderHook(() => useProjects('target-cluster'));

    expect(result.current).toEqual([[], true, error]);
  });

  it('uses the selected cluster when watching project resources', () => {
    mockUseProjectResources.mockReturnValue([[], false, undefined]);

    renderHook(() => useProjects('target-cluster'));

    expect(mockUseProjectResources).toHaveBeenCalledWith('target-cluster', false);
  });

  it('filters system projects when requested', () => {
    mockUseProjectResources.mockReturnValue([
      [project('default'), project('kube-system')],
      true,
      undefined,
    ]);

    const { result } = renderHook(() => useProjects('target-cluster', true));

    expect(result.current).toEqual([['default'], true, undefined]);
    expect(mockUseProjectResources).toHaveBeenCalledWith('target-cluster', true);
  });
});
