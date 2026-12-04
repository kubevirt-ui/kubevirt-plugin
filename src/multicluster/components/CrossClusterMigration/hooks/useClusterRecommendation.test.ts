import { consoleFetch } from '@openshift-console/dynamic-plugin-sdk';
import { act, renderHook, waitFor } from '@testing-library/react';

import useClusterRecommendation from './useClusterRecommendation';
import { type MigrationTargetResponse } from './useClusterRecommendationTypes';

jest.mock('@openshift-console/dynamic-plugin-sdk', () => ({
  consoleFetch: jest.fn(),
}));

const mockConsoleFetch = consoleFetch as jest.MockedFunction<typeof consoleFetch>;

const params = {
  cluster: 'source-cluster',
  vmName: 'test-vm',
  vmNamespace: 'test-namespace',
};

const successResponse = (payload: unknown, ok = true, status = 200) =>
  ({
    json: async () => payload,
    ok,
    status,
    statusText: status === 200 ? 'OK' : 'Bad Request',
  }) as Response;

const responseData: MigrationTargetResponse = {
  candidates: [
    {
      availableCPUCores: 8,
      availableMemoryBytes: 16384,
      bestNode: 'target-node',
      cluster: 'target-cluster',
      cpuScore: 90,
      matchedStorageClasses: ['standard'],
      memoryScore: 90,
      storageScore: 90,
      storageType: 'cloud',
      totalScore: 90,
    },
  ],
  excludedClusters: [],
  recommendation: {
    availableCPUCores: 8,
    availableMemoryBytes: 16384,
    cluster: 'target-cluster',
    node: 'target-node',
    storageType: 'cloud',
    totalScore: 90,
  },
  sourceVM: {
    cluster: 'source-cluster',
    cpuCores: 2,
    memoryBytes: 4096,
    name: 'test-vm',
    namespace: 'test-namespace',
    volumes: [],
  },
};

describe('useClusterRecommendation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not fetch until the recommendation is requested', () => {
    const { result } = renderHook(() => useClusterRecommendation('/advisor', params));

    expect(mockConsoleFetch).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
    expect(result.current.loaded).toBe(false);
  });

  it('fetches the migration-target endpoint with the VM query parameters', async () => {
    mockConsoleFetch.mockResolvedValueOnce(successResponse(responseData));

    const { result } = renderHook(() => useClusterRecommendation('/advisor', params));

    await act(async () => {
      result.current.fetchRecommendation();
    });

    expect(mockConsoleFetch).toHaveBeenCalledWith(
      '/advisor/api/v1/migration-targets?cluster=source-cluster&vmName=test-vm&vmNamespace=test-namespace',
      {},
      undefined,
    );
    expect(result.current.data).toEqual(responseData);
    expect(result.current.error).toBeNull();
    expect(result.current.loaded).toBe(true);
    expect(result.current.loading).toBe(false);
  });

  it('reports HTTP failures and supports retrying a failed request', async () => {
    mockConsoleFetch.mockResolvedValueOnce(successResponse(null, false, 500));
    mockConsoleFetch.mockResolvedValueOnce(successResponse(responseData));

    const { result } = renderHook(() => useClusterRecommendation('/advisor', params));

    await act(async () => {
      result.current.fetchRecommendation();
    });

    expect(result.current.error?.message).toBe('Request failed with 500');
    expect(result.current.data).toBeNull();
    expect(result.current.loaded).toBe(true);

    await act(async () => {
      result.current.fetchRecommendation();
    });

    expect(mockConsoleFetch).toHaveBeenCalledTimes(2);
    expect(result.current.data).toEqual(responseData);
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('reports an invalid successful response', async () => {
    mockConsoleFetch.mockResolvedValueOnce(successResponse(null));

    const { result } = renderHook(() => useClusterRecommendation('/advisor', params));

    await act(async () => {
      result.current.fetchRecommendation();
    });

    expect(result.current.error?.message).toBe('Invalid cluster recommendation response');
    expect(result.current.data).toBeNull();
    expect(result.current.loaded).toBe(true);
    expect(result.current.loading).toBe(false);
  });

  it('does not request recommendations with incomplete VM parameters', () => {
    const { result } = renderHook(() =>
      useClusterRecommendation('/advisor', { ...params, vmName: '' }),
    );

    act(() => {
      result.current.fetchRecommendation();
    });

    expect(mockConsoleFetch).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  it('fetches again when the requested VM changes after the first request', async () => {
    mockConsoleFetch.mockResolvedValueOnce(successResponse(responseData));

    const { rerender, result } = renderHook(
      ({ vmName }: { vmName: string }) =>
        useClusterRecommendation('/advisor', { ...params, vmName }),
      { initialProps: { vmName: 'first-vm' } },
    );

    await act(async () => {
      result.current.fetchRecommendation();
    });
    expect(result.current.data).toEqual(responseData);

    mockConsoleFetch.mockResolvedValueOnce(
      successResponse({
        ...responseData,
        sourceVM: { ...responseData.sourceVM, name: 'second-vm' },
      }),
    );

    rerender({ vmName: 'second-vm' });

    await waitFor(() => {
      expect(result.current.data?.sourceVM.name).toBe('second-vm');
    });
    expect(mockConsoleFetch).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBeNull();
  });

  it('ignores a stale response after the VM changes', async () => {
    let resolveFirstRequest: (response: Response) => void;
    mockConsoleFetch.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveFirstRequest = resolve;
        }),
    );
    mockConsoleFetch.mockResolvedValueOnce(
      successResponse({
        ...responseData,
        sourceVM: { ...responseData.sourceVM, name: 'second-vm' },
      }),
    );

    const { rerender, result } = renderHook(
      ({ vmName }: { vmName: string }) =>
        useClusterRecommendation('/advisor', { ...params, vmName }),
      { initialProps: { vmName: 'first-vm' } },
    );

    await act(async () => {
      result.current.fetchRecommendation();
    });

    rerender({ vmName: 'second-vm' });

    await act(async () => {
      resolveFirstRequest?.(successResponse(responseData));
    });

    await waitFor(() => {
      expect(result.current.data?.sourceVM.name).toBe('second-vm');
    });
    expect(mockConsoleFetch).toHaveBeenCalledTimes(2);
  });
});
