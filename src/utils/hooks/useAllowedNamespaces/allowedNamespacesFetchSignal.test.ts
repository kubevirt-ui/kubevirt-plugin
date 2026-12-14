import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

import {
  ensureAllowedNamespace,
  ensureAndRefreshAllowedNamespace,
  getAllowedNamespacesCacheEntry,
  getAllowedNamespacesFetchResult,
  refreshAllowedNamespacesFetch,
  resetAllowedNamespacesFetchCache,
  retainAllowedNamespacesFetch,
} from './allowedNamespacesFetchSignal';
import { PENDING_ALLOWED_NAMESPACE_GRACE_MS } from './allowedNamespacesFetchState';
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

describe('allowedNamespacesFetchSignal ensure', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetAllowedNamespacesFetchCache();
  });

  it('appends a namespace that is missing from the cache', async () => {
    mockRequestAllowedNamespaces.mockResolvedValue({ allowedNamespaces: ['existing'] });

    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    ensureAllowedNamespace(accessReview, 'new-project');

    expect(getAllowedNamespacesCacheEntry(accessReview)?.data?.allowedNamespaces).toEqual([
      'existing',
      'new-project',
    ]);
  });

  it('is idempotent when the namespace is already allowed', async () => {
    mockRequestAllowedNamespaces.mockResolvedValue({
      allowedNamespaces: ['existing', 'new-project'],
    });

    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    ensureAllowedNamespace(accessReview, 'new-project');

    expect(getAllowedNamespacesCacheEntry(accessReview)?.data?.allowedNamespaces).toEqual([
      'existing',
      'new-project',
    ]);
  });

  it('records a pending name when the cache entry is missing', async () => {
    mockRequestAllowedNamespaces.mockResolvedValue({ allowedNamespaces: ['existing'] });

    ensureAllowedNamespace(accessReview, 'new-project');

    expect(getAllowedNamespacesCacheEntry(accessReview)).toBeUndefined();

    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
      'existing',
      'new-project',
    ]);
  });

  it('keeps a pending name when the first SAR result omits it', async () => {
    let resolveLoad: (value: AllowedNamespacesResponse) => void = () => undefined;
    mockRequestAllowedNamespaces.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        }),
    );

    retainAllowedNamespacesFetch(accessReview);
    ensureAllowedNamespace(accessReview, 'new-project');
    resolveLoad({ allowedNamespaces: ['existing'] });
    await flushMicrotasks();

    expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
      'existing',
      'new-project',
    ]);
  });

  it('drops an unconfirmed pending name after the grace period', async () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

      mockRequestAllowedNamespaces
        .mockResolvedValueOnce({ allowedNamespaces: ['existing'] })
        .mockResolvedValueOnce({ allowedNamespaces: ['existing'] });

      retainAllowedNamespacesFetch(accessReview);
      await flushMicrotasks();

      ensureAllowedNamespace(accessReview, 'new-project');
      expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
        'existing',
        'new-project',
      ]);

      jest.advanceTimersByTime(PENDING_ALLOWED_NAMESPACE_GRACE_MS);
      refreshAllowedNamespacesFetch(accessReview);
      await flushMicrotasks();

      expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
        'existing',
      ]);
    } finally {
      jest.useRealTimers();
    }
  });

  it('ignores names that are not DNS-1123 labels', async () => {
    mockRequestAllowedNamespaces.mockResolvedValue({ allowedNamespaces: ['existing'] });

    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    ensureAllowedNamespace(accessReview, '');
    ensureAllowedNamespace(accessReview, 'My_Project');

    expect(getAllowedNamespacesCacheEntry(accessReview)?.data?.allowedNamespaces).toEqual([
      'existing',
    ]);
  });

  it('ensureAndRefreshAllowedNamespace patches then reloads when retained', async () => {
    mockRequestAllowedNamespaces
      .mockResolvedValueOnce({ allowedNamespaces: ['existing'] })
      .mockResolvedValueOnce({ allowedNamespaces: ['existing'] });

    retainAllowedNamespacesFetch(accessReview);
    await flushMicrotasks();

    ensureAndRefreshAllowedNamespace(accessReview, 'new-project');
    await flushMicrotasks();

    expect(mockRequestAllowedNamespaces).toHaveBeenCalledTimes(2);
    expect(getAllowedNamespacesFetchResult(accessReview).data?.allowedNamespaces).toEqual([
      'existing',
      'new-project',
    ]);
  });

  it('ensureAndRefreshAllowedNamespace does not fetch without consumers', () => {
    ensureAndRefreshAllowedNamespace(accessReview, 'new-project');

    expect(mockRequestAllowedNamespaces).not.toHaveBeenCalled();
    refreshAllowedNamespacesFetch(accessReview);
    expect(mockRequestAllowedNamespaces).not.toHaveBeenCalled();
  });
});
