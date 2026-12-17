import { type KubevirtFilterState } from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';

import { NAMESPACE_PARAM } from './consts';

export const clearCatalogSearchParams = (
  prev: URLSearchParams,
  filters: KubevirtFilterState,
): URLSearchParams => {
  const next = new URLSearchParams(prev);
  for (const key of Object.keys(filters)) {
    next.delete(key);
  }
  next.delete(NAMESPACE_PARAM);
  return next;
};
