import { consoleFetch } from '@openshift-console/dynamic-plugin-sdk';
import { act, renderHook, waitFor } from '@testing-library/react';

import useProjects from './useProjects';

let baseK8sPathLoaded = true;

jest.mock('@multicluster/hooks/useK8sBaseAPIPath', () => ({
  __esModule: true,
  default: (cluster?: string): [string | undefined, boolean] => [
    cluster ? `/proxy/${cluster}` : '/api/kubernetes',
    baseK8sPathLoaded,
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
    baseK8sPathLoaded = true;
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

  it('clears stale projects while the target cluster API path is loading', async () => {
    mockConsoleFetch.mockResolvedValueOnce(
      successResponse([{ metadata: { name: 'target-project' } }]),
    );

    const { rerender, result } = renderHook(() => useProjects('target-cluster'));

    await waitFor(() => {
      expect(result.current[1]).toBe(true);
    });
    expect(result.current[0]).toEqual(['target-project']);

    baseK8sPathLoaded = false;
    rerender();

    expect(result.current[0]).toEqual([]);
    expect(result.current[1]).toBe(false);
    expect(result.current[2]).toBeUndefined();
  });

  it('clears the previous cluster projects when the new cluster project load fails', async () => {
    mockConsoleFetch.mockResolvedValueOnce(
      successResponse([{ metadata: { name: 'cluster-a-project' } }]),
    );

    const { rerender, result } = renderHook(
      ({ cluster }: { cluster: string }) => useProjects(cluster),
      { initialProps: { cluster: 'cluster-a' } },
    );

    await waitFor(() => {
      expect(result.current[1]).toBe(true);
    });
    expect(result.current[0]).toEqual(['cluster-a-project']);

    mockConsoleFetch.mockRejectedValueOnce(new Error('Unable to load cluster-b projects'));
    rerender({ cluster: 'cluster-b' });

    await waitFor(() => {
      expect(result.current[2]?.message).toBe('Unable to load cluster-b projects');
    });
    expect(result.current[0]).toEqual([]);
    expect(result.current[1]).toBe(true);
  });

  it('keeps the last successful projects when a background refresh fails', async () => {
    jest.useFakeTimers();

    mockConsoleFetch.mockResolvedValueOnce(successResponse([{ metadata: { name: 'initial' } }]));

    const { result } = renderHook(() => useProjects('target-cluster'));

    await waitFor(() => {
      expect(result.current[1]).toBe(true);
    });
    expect(result.current[0]).toEqual(['initial']);

    mockConsoleFetch.mockRejectedValueOnce(new Error('Temporary refresh failure'));

    await act(async () => {
      jest.advanceTimersByTime(30_000);
    });

    await waitFor(() => {
      expect(result.current[2]?.message).toBe('Temporary refresh failure');
    });
    expect(result.current[0]).toEqual(['initial']);
    expect(result.current[1]).toBe(true);

    jest.useRealTimers();
  });

  it('refreshes projects while the hook remains mounted', async () => {
    jest.useFakeTimers();

    mockConsoleFetch.mockResolvedValueOnce(successResponse([{ metadata: { name: 'initial' } }]));

    const { result } = renderHook(() => useProjects('target-cluster'));

    await waitFor(() => {
      expect(result.current[1]).toBe(true);
    });
    expect(result.current[0]).toEqual(['initial']);

    mockConsoleFetch.mockResolvedValueOnce(successResponse([{ metadata: { name: 'refreshed' } }]));

    await act(async () => {
      jest.advanceTimersByTime(30_000);
    });

    await waitFor(() => {
      expect(result.current[0]).toEqual(['refreshed']);
    });
    expect(mockConsoleFetch).toHaveBeenCalledTimes(2);

    jest.useRealTimers();
  });
});
