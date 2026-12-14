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
      const nextParams = toURLSearchParams(
        typeof nextInit === 'function' ? nextInit(rawSearchParams) : nextInit,
      );

      // Defer so this does not add a query string before the console namespace
      // listener runs. That listener pushes a duplicate entry when search is set.
      window.setTimeout(() => {
        const currentParams = new URLSearchParams(window.location.search);
        if (areSearchParamsEqual(currentParams, nextParams)) {
          return;
        }

        setSearchParams(nextParams, { replace: true, ...navigateOptions });
      }, 0);
    },
    [rawSearchParams, setSearchParams],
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
