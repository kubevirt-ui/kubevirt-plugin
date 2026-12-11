import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

import {
  getAllowedNamespacesCacheEntry,
  getCacheKey,
  getConsumerCount,
  getPendingAllowedNamespaces,
  isCurrentFetchGeneration,
  nextFetchGeneration,
  prunePendingAllowedNamespaces,
  setAllowedNamespacesCacheEntry,
  unionAllowedNamespaces,
} from './allowedNamespacesFetchState';
import { type AllowedNamespacesResponse } from './types';
import { requestAllowedNamespaces } from './utils';

const toFetchError = (reason: unknown): Error =>
  reason instanceof Error ? reason : new Error(String(reason));

export const withPendingAllowedNamespaces = (
  accessReview: FleetAccessReviewResourceAttributes,
  allowedNamespaces: string[] | undefined,
): AllowedNamespacesResponse => ({
  allowedNamespaces: unionAllowedNamespaces(
    allowedNamespaces,
    getPendingAllowedNamespaces(getCacheKey(accessReview)),
  ),
});

const completeAllowedNamespacesFetch = (
  accessReview: FleetAccessReviewResourceAttributes,
  generation: number,
  data: AllowedNamespacesResponse,
): void => {
  const key = getCacheKey(accessReview);
  if (!isCurrentFetchGeneration(key, generation)) {
    return;
  }

  prunePendingAllowedNamespaces(key, data.allowedNamespaces);

  if (getConsumerCount(key) <= 0) {
    return;
  }

  setAllowedNamespacesCacheEntry(accessReview, {
    data: withPendingAllowedNamespaces(accessReview, data.allowedNamespaces),
    error: null,
    loading: false,
  });
};

const failAllowedNamespacesFetch = (
  accessReview: FleetAccessReviewResourceAttributes,
  generation: number,
  reason: unknown,
  keepPreviousData: boolean,
): void => {
  const key = getCacheKey(accessReview);
  if (!isCurrentFetchGeneration(key, generation) || getConsumerCount(key) <= 0) {
    return;
  }

  const previous = getAllowedNamespacesCacheEntry(accessReview);
  const canKeepPreviousData = keepPreviousData && Boolean(previous?.data);
  setAllowedNamespacesCacheEntry(accessReview, {
    data: canKeepPreviousData ? previous?.data : undefined,
    error: canKeepPreviousData ? null : toFetchError(reason),
    loading: false,
  });
};

export const startAllowedNamespacesFetch = (
  accessReview: FleetAccessReviewResourceAttributes,
  keepPreviousData: boolean,
): void => {
  const generation = nextFetchGeneration(getCacheKey(accessReview));
  const previous = getAllowedNamespacesCacheEntry(accessReview);

  setAllowedNamespacesCacheEntry(accessReview, {
    data: keepPreviousData ? previous?.data : undefined,
    error: null,
    loading: true,
  });

  void requestAllowedNamespaces(accessReview)
    .then((data) => {
      completeAllowedNamespacesFetch(accessReview, generation, data);
    })
    .catch((reason) => {
      failAllowedNamespacesFetch(accessReview, generation, reason, keepPreviousData);
    });
};
