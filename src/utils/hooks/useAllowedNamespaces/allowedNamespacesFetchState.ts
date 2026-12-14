import { signal } from '@preact/signals-react';
import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

import { type AllowedNamespacesFetchEntry } from './types';
import { getAllowedNamespacesRequestKey } from './utils';

export type FetchCacheEntry = AllowedNamespacesFetchEntry & { loading: boolean };

/** How long a newly ensured namespace may stay pending before SAR confirmation. */
export const PENDING_ALLOWED_NAMESPACE_GRACE_MS = 60_000;

export const allowedNamespacesFetchCache = signal<ReadonlyMap<string, FetchCacheEntry>>(new Map());

const consumerCountByKey = new Map<string, number>();
const pendingNamespacesByKey = new Map<string, Map<string, number>>();
const fetchGenerationByKey = new Map<string, number>();

export const getCacheKey = (accessReview: FleetAccessReviewResourceAttributes): string =>
  getAllowedNamespacesRequestKey(accessReview);

export const getConsumerCount = (key: string): number => consumerCountByKey.get(key) ?? 0;

export const incrementConsumerCount = (key: string): number => {
  const nextCount = getConsumerCount(key) + 1;
  consumerCountByKey.set(key, nextCount);
  return nextCount;
};

export const decrementConsumerCount = (key: string): number => {
  const nextCount = getConsumerCount(key) - 1;
  if (nextCount <= 0) {
    consumerCountByKey.delete(key);
    return 0;
  }

  consumerCountByKey.set(key, nextCount);
  return nextCount;
};

export const nextFetchGeneration = (key: string): number => {
  const nextGeneration = (fetchGenerationByKey.get(key) ?? 0) + 1;
  fetchGenerationByKey.set(key, nextGeneration);
  return nextGeneration;
};

export const isCurrentFetchGeneration = (key: string, generation: number): boolean =>
  fetchGenerationByKey.get(key) === generation;

export const addPendingAllowedNamespace = (key: string, namespaceName: string): void => {
  const pending = pendingNamespacesByKey.get(key) ?? new Map<string, number>();
  if (!pending.has(namespaceName)) {
    pending.set(namespaceName, Date.now());
  }
  pendingNamespacesByKey.set(key, pending);
};

const clearPendingIfEmpty = (key: string, pending: Map<string, number>): void => {
  if (pending.size === 0) {
    pendingNamespacesByKey.delete(key);
  }
};

export const getPendingAllowedNamespaces = (key: string): string[] => {
  const pending = pendingNamespacesByKey.get(key);
  if (!pending) {
    return [];
  }

  const now = Date.now();
  for (const [name, addedAt] of pending) {
    if (now - addedAt >= PENDING_ALLOWED_NAMESPACE_GRACE_MS) {
      pending.delete(name);
    }
  }
  clearPendingIfEmpty(key, pending);

  return [...(pendingNamespacesByKey.get(key)?.keys() ?? [])];
};

export const prunePendingAllowedNamespaces = (key: string, allowedNamespaces: string[]): void => {
  const pending = pendingNamespacesByKey.get(key);
  if (!pending) {
    return;
  }

  const allowed = new Set(allowedNamespaces);
  const now = Date.now();
  for (const [name, addedAt] of pending) {
    if (allowed.has(name) || now - addedAt >= PENDING_ALLOWED_NAMESPACE_GRACE_MS) {
      pending.delete(name);
    }
  }

  clearPendingIfEmpty(key, pending);
};

export const unionAllowedNamespaces = (
  allowedNamespaces: string[] | undefined,
  pending: string[],
): string[] => {
  if (pending.length === 0) {
    return allowedNamespaces ?? [];
  }

  const merged = new Set(allowedNamespaces ?? []);
  for (const name of pending) {
    merged.add(name);
  }
  return [...merged];
};

export const hasAllowedNamespacesCacheEntry = (
  accessReview: FleetAccessReviewResourceAttributes,
): boolean => allowedNamespacesFetchCache.value.has(getCacheKey(accessReview));

export const getAllowedNamespacesCacheEntry = (
  accessReview: FleetAccessReviewResourceAttributes,
): FetchCacheEntry | undefined => allowedNamespacesFetchCache.value.get(getCacheKey(accessReview));

export const setAllowedNamespacesCacheEntry = (
  accessReview: FleetAccessReviewResourceAttributes,
  entry: FetchCacheEntry,
): void => {
  allowedNamespacesFetchCache.value = new Map(allowedNamespacesFetchCache.value).set(
    getCacheKey(accessReview),
    entry,
  );
};

export const removeAllowedNamespacesCacheEntry = (
  accessReview: FleetAccessReviewResourceAttributes,
): void => {
  const key = getCacheKey(accessReview);
  const next = new Map(allowedNamespacesFetchCache.value);
  next.delete(key);
  allowedNamespacesFetchCache.value = next;
};

export const resetAllowedNamespacesFetchCache = (): void => {
  consumerCountByKey.clear();
  pendingNamespacesByKey.clear();
  fetchGenerationByKey.clear();
  allowedNamespacesFetchCache.value = new Map();
};
