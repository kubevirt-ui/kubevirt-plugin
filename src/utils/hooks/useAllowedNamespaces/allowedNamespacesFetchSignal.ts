import { isDNS1123Label } from '@kubevirt-utils/utils/validation';
import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

import {
  startAllowedNamespacesFetch,
  withPendingAllowedNamespaces,
} from './allowedNamespacesFetchRequest';
import {
  addPendingAllowedNamespace,
  decrementConsumerCount,
  getAllowedNamespacesCacheEntry,
  getCacheKey,
  getConsumerCount,
  hasAllowedNamespacesCacheEntry,
  incrementConsumerCount,
  nextFetchGeneration,
  removeAllowedNamespacesCacheEntry,
  setAllowedNamespacesCacheEntry,
} from './allowedNamespacesFetchState';
import { type UseFetchAllowedNamespacesResult } from './types';

export {
  allowedNamespacesFetchCache,
  getAllowedNamespacesCacheEntry,
  hasAllowedNamespacesCacheEntry,
  resetAllowedNamespacesFetchCache,
} from './allowedNamespacesFetchState';

export const allowedNamespacesFetchNotLoaded: UseFetchAllowedNamespacesResult = {
  data: undefined,
  error: null,
  loaded: false,
};

export const loadAllowedNamespaces = (accessReview: FleetAccessReviewResourceAttributes): void => {
  if (hasAllowedNamespacesCacheEntry(accessReview)) {
    return;
  }

  startAllowedNamespacesFetch(accessReview, false);
};

export const ensureAllowedNamespace = (
  accessReview: FleetAccessReviewResourceAttributes,
  namespaceName: string,
): void => {
  if (!isDNS1123Label(namespaceName)) {
    return;
  }

  addPendingAllowedNamespace(getCacheKey(accessReview), namespaceName);

  const entry = getAllowedNamespacesCacheEntry(accessReview);
  if (!entry?.data) {
    return;
  }

  setAllowedNamespacesCacheEntry(accessReview, {
    ...entry,
    data: withPendingAllowedNamespaces(accessReview, entry.data.allowedNamespaces),
  });
};

export const refreshAllowedNamespacesFetch = (
  accessReview: FleetAccessReviewResourceAttributes,
): void => {
  if (getConsumerCount(getCacheKey(accessReview)) <= 0) {
    return;
  }

  startAllowedNamespacesFetch(accessReview, true);
};

export const ensureAndRefreshAllowedNamespace = (
  accessReview: FleetAccessReviewResourceAttributes,
  namespaceName: string,
): void => {
  ensureAllowedNamespace(accessReview, namespaceName);
  refreshAllowedNamespacesFetch(accessReview);
};

export const retainAllowedNamespacesFetch = (
  accessReview: FleetAccessReviewResourceAttributes,
): void => {
  incrementConsumerCount(getCacheKey(accessReview));
  loadAllowedNamespaces(accessReview);
};

export const releaseAllowedNamespacesFetch = (
  accessReview: FleetAccessReviewResourceAttributes,
): void => {
  const key = getCacheKey(accessReview);
  if (decrementConsumerCount(key) > 0) {
    return;
  }

  // Invalidate in-flight requests so a released consumer cannot complete after
  // a new consumer retains the same cache key.
  nextFetchGeneration(key);
  removeAllowedNamespacesCacheEntry(accessReview);
};

export const getAllowedNamespacesFetchResult = (
  accessReview: FleetAccessReviewResourceAttributes | null,
): UseFetchAllowedNamespacesResult => {
  if (!accessReview) {
    return allowedNamespacesFetchNotLoaded;
  }

  const entry = getAllowedNamespacesCacheEntry(accessReview);
  if (!entry?.data) {
    if (entry?.error) {
      return {
        data: undefined,
        error: entry.error,
        loaded: true,
      };
    }

    return allowedNamespacesFetchNotLoaded;
  }

  return {
    data: withPendingAllowedNamespaces(accessReview, entry.data.allowedNamespaces),
    error: entry.error,
    loaded: true,
  };
};
