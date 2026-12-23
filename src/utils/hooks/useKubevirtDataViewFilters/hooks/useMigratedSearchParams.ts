import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type SetURLSearchParams, useSearchParams } from 'react-router';

import { migrateLegacyFilterParams } from '../utils';

import { areSearchParamsEqual, toURLSearchParams } from './searchParamsEqual';

type UseMigratedSearchParams = () => [URLSearchParams, SetURLSearchParams];

const useMigratedSearchParams: UseMigratedSearchParams = () => {
  const [rawSearchParams, setSearchParams] = useSearchParams();

  const migratedParams = useMemo(
    () => migrateLegacyFilterParams(rawSearchParams),
    [rawSearchParams],
  );
  const searchParams = migratedParams ?? rawSearchParams;

  const setSearchParamsIfChanged = useCallback<SetURLSearchParams>(
    (nextInit, navigateOptions) => {
      const currentParams = new URLSearchParams(window.location.search);
      const nextParams = toURLSearchParams(
        typeof nextInit === 'function' ? nextInit(new URLSearchParams(currentParams)) : nextInit,
      );

      if (areSearchParamsEqual(currentParams, nextParams)) return;

      setSearchParams(nextParams, { replace: true, ...navigateOptions });
    },
    [setSearchParams],
  );

  const migrationDoneRef = useRef(false);
  useEffect(() => {
    if (migratedParams && !migrationDoneRef.current) {
      migrationDoneRef.current = true;
      setSearchParams(migratedParams, { replace: true });
    }
  }, [migratedParams, setSearchParams]);

  return [searchParams, setSearchParamsIfChanged];
};

export default useMigratedSearchParams;
