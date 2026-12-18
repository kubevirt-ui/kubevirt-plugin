import { consoleFetch } from '@openshift-console/dynamic-plugin-sdk';
import { act, renderHook } from '@testing-library/react';

import useCaExchange from './useCaExchange';

jest.mock('@openshift-console/dynamic-plugin-sdk', () => ({
  consoleFetch: jest.fn(),
}));

const mockConsoleFetch = consoleFetch as jest.MockedFunction<typeof consoleFetch>;

const successResponse = (payload: unknown, ok = true, status = 200) =>
  ({
    json: async () => payload,
    ok,
    status,
    statusText: status === 200 ? 'OK' : 'Bad Request',
  }) as Response;

describe('useCaExchange', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('includes clearKubevirtCA when enabled', async () => {
    mockConsoleFetch.mockResolvedValueOnce(
      successResponse({
        status: 'success',
      }),
    );

    const { result } = renderHook(() =>
      useCaExchange('/advisor', true, 'source-cluster', 'target-cluster'),
    );

    act(() => {
      result.current.setClearKubevirtCA(true);
    });

    await act(async () => {
      result.current.exchange();
    });

    expect(JSON.parse(mockConsoleFetch.mock.calls[0][1].body as string)).toEqual({
      clearKubevirtCA: true,
      clusterA: 'source-cluster',
      clusterB: 'target-cluster',
    });
  });

  it('does not re-post when the advisor route returns after a completed exchange', async () => {
    mockConsoleFetch.mockResolvedValueOnce(successResponse({ status: 'success' }));

    const { rerender, result } = renderHook(
      ({ advisorBaseURL }: { advisorBaseURL: null | string }) =>
        useCaExchange(advisorBaseURL, true, 'source', 'target'),
      { initialProps: { advisorBaseURL: '/advisor' } },
    );

    await act(async () => {
      result.current.exchange();
    });

    expect(mockConsoleFetch).toHaveBeenCalledTimes(1);

    await act(async () => {
      rerender({ advisorBaseURL: null });
      rerender({ advisorBaseURL: '/advisor' });
    });

    expect(mockConsoleFetch).toHaveBeenCalledTimes(1);
    expect(result.current.isReady).toBe(true);
  });

  it('does not re-post when clearKubevirtCA is toggled without another exchange click', async () => {
    mockConsoleFetch.mockResolvedValueOnce(successResponse({ status: 'success' }));

    const { result } = renderHook(() => useCaExchange('/advisor', true, 'source', 'target'));

    await act(async () => {
      result.current.exchange();
    });

    expect(mockConsoleFetch).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.setClearKubevirtCA(true);
    });

    expect(mockConsoleFetch).toHaveBeenCalledTimes(1);
  });

  it('posts the source and target ManagedCluster names', async () => {
    mockConsoleFetch.mockResolvedValueOnce(
      successResponse({
        clusterA: { caVerified: true, cluster: 'source-cluster' },
        clusterB: { caVerified: true, cluster: 'target-cluster' },
        status: 'success',
      }),
    );

    const { result } = renderHook(() =>
      useCaExchange(
        '/api/proxy/plugin/kubevirt-plugin/mtv-advisor',
        true,
        'source-cluster',
        'target-cluster',
      ),
    );

    await act(async () => {
      result.current.exchange();
    });

    expect(mockConsoleFetch).toHaveBeenCalledWith(
      '/api/proxy/plugin/kubevirt-plugin/mtv-advisor/api/v1/proxy-cclm/ca-exchange',
      {
        body: JSON.stringify({ clusterA: 'source-cluster', clusterB: 'target-cluster' }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      },
      undefined,
    );
    expect(result.current.state).toBe('success');
    expect(result.current.isReady).toBe(true);
  });

  it('marks successful responses with warnings as ready with warnings', async () => {
    mockConsoleFetch.mockResolvedValueOnce(
      successResponse({
        status: 'success',
        warnings: [{ cluster: 'target-cluster', code: 'CA_LIMIT', message: 'Approaching limit' }],
      }),
    );

    const { result } = renderHook(() => useCaExchange('/advisor', true, 'source', 'target'));

    await act(async () => {
      result.current.exchange();
    });

    expect(result.current.state).toBe('warning');
    expect(result.current.isReady).toBe(true);
    expect(result.current.response?.warnings).toHaveLength(1);
  });

  it('does not mark a partial exchange as ready', async () => {
    mockConsoleFetch.mockResolvedValueOnce(successResponse({ status: 'partial' }));

    const { result } = renderHook(() => useCaExchange('/advisor', true, 'source', 'target'));

    await act(async () => {
      result.current.exchange();
    });

    expect(result.current.state).toBe('warning');
    expect(result.current.isReady).toBe(false);
  });

  it('captures failed responses and errors', async () => {
    mockConsoleFetch.mockResolvedValueOnce(
      successResponse(
        { message: 'The kubevirt-ca ConfigMap is too large', status: 'failed' },
        false,
        400,
      ),
    );

    const { result } = renderHook(() => useCaExchange('/advisor', true, 'source', 'target'));

    await act(async () => {
      result.current.exchange();
    });

    expect(result.current.state).toBe('failure');
    expect(result.current.isReady).toBe(false);
    expect(result.current.error?.message).toBe('The kubevirt-ca ConfigMap is too large');
  });

  it('does not call the hub API without a target cluster', async () => {
    const { result } = renderHook(() => useCaExchange('/advisor', true, 'source', ''));

    await act(async () => {
      result.current.exchange();
    });

    expect(mockConsoleFetch).not.toHaveBeenCalled();
    expect(result.current.state).toBe('idle');
  });
});

it('reports an unavailable advisor route after it finishes loading', async () => {
  const { result } = renderHook(() => useCaExchange(null, true, 'source', 'target'));

  await act(async () => {
    result.current.exchange();
  });

  expect(mockConsoleFetch).not.toHaveBeenCalled();
  expect(result.current.state).toBe('failure');
  expect(result.current.error?.message).toBe('The migration advisor route is not available.');
});

it('ignores stale exchange results after the cluster pair changes', async () => {
  let resolveFetch: (response: Response) => void;
  mockConsoleFetch.mockImplementationOnce(
    () =>
      new Promise<Response>((resolve) => {
        resolveFetch = resolve;
      }),
  );

  const { rerender, result } = renderHook(
    ({ targetCluster }: { targetCluster: string }) =>
      useCaExchange('/advisor', true, 'source', targetCluster),
    { initialProps: { targetCluster: 'target-a' } },
  );

  await act(async () => {
    result.current.exchange();
  });

  rerender({ targetCluster: 'target-b' });

  expect(mockConsoleFetch).toHaveBeenCalledTimes(1);
  expect(JSON.parse(mockConsoleFetch.mock.calls[0][1].body as string)).toEqual({
    clusterA: 'source',
    clusterB: 'target-a',
  });

  await act(async () => {
    resolveFetch?.(successResponse({ status: 'success' }));
  });

  expect(result.current.state).toBe('idle');
  expect(result.current.response).toBeNull();
  expect(result.current.isReady).toBe(false);
  expect(result.current.isExchanging).toBe(false);
});
