import { useEffect, useState } from 'react';

import useDeepCompareMemoize from '@kubevirt-utils/hooks/useDeepCompareMemoize/useDeepCompareMemoize';
import { consoleFetch } from '@openshift-console/dynamic-plugin-sdk';

export type ConsoleFetchOptions = RequestInit & {
  refreshKey?: number | string;
};

export type ConsoleFetchResponse<R> = {
  data: R | undefined;
  error: Error | null;
  loaded: boolean;
  loading: boolean;
};

const useConsoleFetch = <R>(
  url: null | string,
  timeout?: number,
  options?: ConsoleFetchOptions,
): ConsoleFetchResponse<R> => {
  const [data, setData] = useState<R | undefined>();
  const [error, setError] = useState<Error | null>(null);
  const [loaded, setLoaded] = useState(false);

  const { refreshKey, ...requestInit } = options ?? {};
  const memoizedRequestInit = useDeepCompareMemoize(requestInit);

  useEffect(() => {
    if (!url) {
      setData(undefined);
      setError(null);
      setLoaded(false);
      return;
    }

    let canceled = false;

    setData(undefined);
    setError(null);
    setLoaded(false);

    const fetchData = async (): Promise<void> => {
      try {
        const response = await consoleFetch(url, memoizedRequestInit, timeout);
        const payload: unknown = await response.json().catch(() => undefined);

        if (canceled) return;

        if (!response.ok) {
          const message =
            (payload as { message?: string } | undefined)?.message ??
            `Request failed with ${response.status}`;
          throw new Error(message);
        }

        setData(payload as R);
        setError(null);
      } catch (requestError) {
        if (canceled) return;
        setError(requestError instanceof Error ? requestError : new Error(String(requestError)));
      } finally {
        if (!canceled) setLoaded(true);
      }
    };

    void fetchData();

    return (): void => {
      canceled = true;
    };
  }, [memoizedRequestInit, refreshKey, timeout, url]);

  return { data, error, loaded, loading: Boolean(url) && !loaded };
};

export default useConsoleFetch;
