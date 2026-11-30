import { consoleFetch } from '@openshift-console/dynamic-plugin-sdk';
import { renderHook, waitFor } from '@testing-library/react';

import useProjects from './useProjects';

jest.mock('@multicluster/hooks/useK8sBaseAPIPath', () => ({
  __esModule: true,
  default: (cluster?: string): [string, boolean] => [
    cluster ? `/proxy/${cluster}` : '/api/kubernetes',
    true,
  ],
}));

jest.mock('@openshift-console/dynamic-plugin-sdk', () => ({
  consoleFetch: jest.fn(),
}));

const mockConsoleFetch = consoleFetch as jest.MockedFunction<typeof consoleFetch>;

const successResponse = (items: { metadata: { name: string } }[]): Response =>
  ({
    json: async () => ({ items }),
    ok: true,
    status: 200,
    statusText: 'OK',
  }) as unknown as Response;

describe('useProjects', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads projects from the managed-cluster proxy', async () => {
    mockConsoleFetch.mockResolvedValueOnce(
      successResponse([{ metadata: { name: 'zeta' } }, { metadata: { name: 'alpha' } }]),
    );

    const { result } = renderHook(() => useProjects('target-cluster'));

    await waitFor(() => {
      expect(result.current[1]).toBe(true);
    });

    expect(mockConsoleFetch).toHaveBeenCalledWith(
      '/proxy/target-cluster/apis/project.openshift.io/v1/projects',
    );
    expect(result.current[0]).toEqual(['alpha', 'zeta']);
    expect(result.current[2]).toBeUndefined();
  });

  it('filters system projects when requested', async () => {
    mockConsoleFetch.mockResolvedValueOnce(
      successResponse([{ metadata: { name: 'default' } }, { metadata: { name: 'kube-system' } }]),
    );

    const { result } = renderHook(() => useProjects('target-cluster', true));

    await waitFor(() => {
      expect(result.current[1]).toBe(true);
    });

    expect(result.current[0]).toEqual(['default']);
  });

  it('returns fetch errors', async () => {
    mockConsoleFetch.mockRejectedValueOnce(new Error('Unable to load projects'));

    const { result } = renderHook(() => useProjects('target-cluster'));

    await waitFor(() => {
      expect(result.current[1]).toBe(true);
    });

    expect(result.current[0]).toEqual([]);
    expect(result.current[2]?.message).toBe('Unable to load projects');
  });
});
