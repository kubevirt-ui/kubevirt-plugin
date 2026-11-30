import { useCallback, useEffect, useState } from 'react';

import { consoleFetch } from '@openshift-console/dynamic-plugin-sdk';

export type CclmCaExchangeState = 'failure' | 'idle' | 'loading' | 'success' | 'warning';

export type CclmCaExchangeClusterStatus = {
  caVerified?: boolean;
  certificateCount?: number;
  cluster?: string;
  writePerformed?: boolean;
};

export type CclmCaExchangeWarning = {
  cluster?: string;
  code?: string;
  message?: string;
};

export type CclmCaExchangeResponse = {
  clusterA?: CclmCaExchangeClusterStatus;
  clusterB?: CclmCaExchangeClusterStatus;
  code?: string;
  message?: string;
  status?: string;
  warnings?: CclmCaExchangeWarning[];
};

type UseCaExchange = {
  error: Error | null;
  exchange: () => Promise<void>;
  isExchanging: boolean;
  isReady: boolean;
  response: CclmCaExchangeResponse | null;
  state: CclmCaExchangeState;
};

const CA_EXCHANGE_PATH = '/api/v1/proxy-cclm/ca-exchange';

const getExchangeState = (response: CclmCaExchangeResponse): CclmCaExchangeState => {
  if (response?.status === 'failed') return 'failure';
  if (response?.status === 'partial' || response?.warnings?.length) return 'warning';
  if (response?.status === 'success') return 'success';
  return 'failure';
};

const useCaExchange = (
  advisorBaseURL: null | string,
  isAdvisorRouteLoaded: boolean,
  sourceCluster: string,
  targetCluster: string,
): UseCaExchange => {
  const [error, setError] = useState<Error | null>(null);
  const [isExchanging, setIsExchanging] = useState(false);
  const [response, setResponse] = useState<CclmCaExchangeResponse | null>(null);
  const [state, setState] = useState<CclmCaExchangeState>('idle');

  useEffect(() => {
    setError(null);
    setResponse(null);
    setState('idle');
  }, [sourceCluster, targetCluster]);

  const exchange = useCallback(async () => {
    if (!sourceCluster || !targetCluster || isExchanging) return;

    if (!advisorBaseURL) {
      if (!isAdvisorRouteLoaded) return;
      setState('failure');
      setError(new Error('The migration advisor route is not available.'));
      return;
    }

    setIsExchanging(true);
    setError(null);
    setResponse(null);
    setState('loading');

    try {
      const fetchResponse = await consoleFetch(`${advisorBaseURL}${CA_EXCHANGE_PATH}`, {
        body: JSON.stringify({
          clusterA: sourceCluster,
          clusterB: targetCluster,
        }),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      });

      const payload = (await fetchResponse.json()) as CclmCaExchangeResponse;

      if (!fetchResponse.ok) {
        throw new Error(
          payload?.message ??
            (fetchResponse.statusText || `Request failed with ${fetchResponse.status}`),
        );
      }

      setResponse(payload);
      setState(getExchangeState(payload));
    } catch (requestError) {
      setResponse(null);
      setState('failure');
      setError(requestError instanceof Error ? requestError : new Error(String(requestError)));
    } finally {
      setIsExchanging(false);
    }
  }, [advisorBaseURL, isAdvisorRouteLoaded, isExchanging, sourceCluster, targetCluster]);

  return {
    error,
    exchange,
    isExchanging,
    isReady: response?.status === 'success',
    response,
    state,
  };
};

export default useCaExchange;
