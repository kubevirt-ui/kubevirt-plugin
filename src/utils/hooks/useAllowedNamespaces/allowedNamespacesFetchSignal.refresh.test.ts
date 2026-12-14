import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

import {
  ensureAllowedNamespace,
  getAllowedNamespacesCacheEntry,
  getAllowedNamespacesFetchResult,
  refreshAllowedNamespacesFetch,
  releaseAllowedNamespacesFetch,
  resetAllowedNamespacesFetchCache,
  retainAllowedNamespacesFetch,
} from './allowedNamespacesFetchSignal';
import { type AllowedNamespacesResponse } from './types';
import { requestAllowedNamespaces } from './utils';

jest.mock('./utils', () => {
  const actual = jest.requireActual('./utils');
  return {
    ...actual,
    requestAllowedNamespaces: jest.fn(),
  };
});

const mockRequestAllowedNamespaces = requestAllowedNamespaces as jest.MockedFunction<
  typeof requestAllowedNamespaces
>;

const accessReview: FleetAccessReviewResourceAttributes = {
  cluster: 'local-cluster',
  group: 'kubevirt.io',
  resource: 'virtualmachines',
  verb: 'create',
};

const flushMicrotasks = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

const mockDeferredRequest = (): ((value: AllowedNamespacesResponse) => void) => {
  let resolveRequest: (value: AllowedNamespacesResponse) => void = () => undefined;
  mockRequestAllowedNamespaces.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
  );
  return (value) => resolveRequest(value);
};

describe('allowedNamespacesFetchSignal refresh', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetAllowedNamespacesFetchCache();
  });

  it('keeps serving previous data with loaded true while a refresh is in flight', async () => {
    mockRequestAllowedNamespaces.mockResolvedValueOnce({ allowedNamespaces: ['existing'] });
    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    const resolveRefresh = mockDeferredRequest();
    refreshAllowedNamespacesFetch(accessReview);

    expect(getAllowedNamespacesCacheEntry(accessReview)?.loading).toBe(true);
    expect(getAllowedNamespacesFetchResult(accessReview)).toEqual({
      data: { allowedNamespaces: ['existing'] },
      error: null,
      loaded: true,
    });

    resolveRefresh({ allowedNamespaces: ['existing', 'new-project'] });
    await flushMicrotasks();

    expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
      'existing',
      'new-project',
    ]);
  });

  it('keeps an ensured name when refresh SAR omits it', async () => {
    mockRequestAllowedNamespaces.mockResolvedValueOnce({ allowedNamespaces: ['existing'] });
    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    ensureAllowedNamespace(accessReview, 'new-project');
    mockRequestAllowedNamespaces.mockResolvedValueOnce({ allowedNamespaces: ['existing'] });
    refreshAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
      'existing',
      'new-project',
    ]);
  });

  it('ignores a stale in-flight response', async () => {
    const resolveLoad = mockDeferredRequest();
    retainAllowedNamespacesFetch(accessReview);

    const resolveRefresh = mockDeferredRequest();
    refreshAllowedNamespacesFetch(accessReview);

    resolveLoad({ allowedNamespaces: ['stale'] });
    await flushMicrotasks();
    resolveRefresh({ allowedNamespaces: ['fresh'] });
    await flushMicrotasks();

    expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
      'fresh',
    ]);
  });

  it('keeps previous data and does not fail-open when refresh errors', async () => {
    mockRequestAllowedNamespaces.mockResolvedValueOnce({ allowedNamespaces: ['existing'] });
    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    mockRequestAllowedNamespaces.mockRejectedValueOnce(new Error('refresh failed'));
    refreshAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    expect(getAllowedNamespacesFetchResult(accessReview)).toEqual({
      data: { allowedNamespaces: ['existing'] },
      error: null,
      loaded: true,
    });
  });

  it('does not reload when there are no consumers', async () => {
    mockRequestAllowedNamespaces.mockResolvedValue({ allowedNamespaces: ['existing'] });

    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();
    releaseAllowedNamespacesFetch(accessReview);

    expect(getAllowedNamespacesCacheEntry(accessReview)).toBeUndefined();

    refreshAllowedNamespacesFetch(accessReview);

    expect(getAllowedNamespacesCacheEntry(accessReview)).toBeUndefined();
    expect(mockRequestAllowedNamespaces).toHaveBeenCalledTimes(1);
  });

  it('does not treat a failed refresh before initial data as a loaded empty allow-list', async () => {
    const resolveLoad = mockDeferredRequest();
    retainAllowedNamespacesFetch(accessReview);

    ensureAllowedNamespace(accessReview, 'new-project');
    mockRequestAllowedNamespaces.mockRejectedValueOnce(new Error('refresh failed'));
    refreshAllowedNamespacesFetch(accessReview);

    resolveLoad({ allowedNamespaces: ['stale-initial'] });
    await flushMicrotasks();

    expect(getAllowedNamespacesFetchResult(accessReview)).toEqual({
      data: undefined,
      error: expect.any(Error),
      loaded: true,
    });
    expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toBeUndefined();
  });

  it('does not let a released consumer overwrite a newer consumer cache', async () => {
    const resolveFirst = mockDeferredRequest();
    retainAllowedNamespacesFetch(accessReview);
    releaseAllowedNamespacesFetch(accessReview);

    const resolveSecond = mockDeferredRequest();
    retainAllowedNamespacesFetch(accessReview);

    resolveSecond({ allowedNamespaces: ['fresh'] });
    await flushMicrotasks();
    resolveFirst({ allowedNamespaces: ['stale'] });
    await flushMicrotasks();

    expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
      'fresh',
    ]);
    expect(mockRequestAllowedNamespaces).toHaveBeenCalledTimes(2);
  });

  it('rejects a released refresh so it cannot clear the next consumer allow-list', async () => {
    mockRequestAllowedNamespaces.mockResolvedValueOnce({ allowedNamespaces: ['existing'] });
    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    let rejectRefresh: (reason?: unknown) => void = () => undefined;
    mockRequestAllowedNamespaces.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectRefresh = reject;
        }),
    );
    refreshAllowedNamespacesFetch(accessReview);
    releaseAllowedNamespacesFetch(accessReview);

    mockRequestAllowedNamespaces.mockResolvedValueOnce({ allowedNamespaces: ['fresh'] });
    retainAllowedNamespacesFetch(accessReview);
    rejectRefresh(new Error('stale refresh failed'));
    await flushMicrotasks();

    expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
      'fresh',
    ]);
  });
});
