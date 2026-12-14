import { type URLSearchParamsInit } from 'react-router';

const searchParamsEntriesKey = (params: URLSearchParams): string =>
  [...params.entries()]
    .map(([key, value]) => `${key}\0${value}`)
    .sort((left, right) => left.localeCompare(right))
    .join('\n');

export const areSearchParamsEqual = (left: URLSearchParams, right: URLSearchParams): boolean =>
  searchParamsEntriesKey(left) === searchParamsEntriesKey(right);

export const toURLSearchParams = (nextInit?: URLSearchParamsInit): URLSearchParams => {
  if (nextInit === undefined) {
    return new URLSearchParams();
  }

  if (nextInit instanceof URLSearchParams) {
    return nextInit;
  }

  if (typeof nextInit === 'string') {
    return new URLSearchParams(nextInit);
  }

  if (Array.isArray(nextInit)) {
    return new URLSearchParams(nextInit);
  }

  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(nextInit)) {
    const values = Array.isArray(value) ? value : [value];

    for (const entry of values) {
      params.append(key, entry);
    }
  }

  return params;
};
