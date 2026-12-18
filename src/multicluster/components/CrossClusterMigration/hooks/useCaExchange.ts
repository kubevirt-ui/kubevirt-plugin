import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import useConsoleFetch from '@kubevirt-utils/hooks/useConsoleFetch';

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
  clearKubevirtCA: boolean;
  error: Error | null;
  exchange: () => void;
  isExchanging: boolean;
  isReady: boolean;
  response: CclmCaExchangeResponse | null;
  setClearKubevirtCA: (value: boolean) => void;
  state: CclmCaExchangeState;
};

type RequestedClusterPair = {
  sourceCluster: string;
  targetCluster: string;
};

const CA_EXCHANGE_PATH = '/api/v1/proxy-cclm/ca-exchange';

const getExchangeState = (response: CclmCaExchangeResponse | undefined): CclmCaExchangeState => {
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
  const [requestedPair, setRequestedPair] = useState<RequestedClusterPair | null>(null);
  const [requestKey, setRequestKey] = useState(0);
  const [routeError, setRouteError] = useState<Error | null>(null);
  const [clearKubevirtCA, setClearKubevirtCA] = useState(false);
  const exchangeBodyRef = useRef('');

  const url = advisorBaseURL ? `${advisorBaseURL}${CA_EXCHANGE_PATH}` : null;
  const isCurrentRequestedPair =
    requestedPair?.sourceCluster === sourceCluster &&
    requestedPair?.targetCluster === targetCluster;
  const requestURL = isCurrentRequestedPair ? url : null;

  const requestInit = useMemo(
    () => ({
      body: exchangeBodyRef.current,
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
    }),
    [requestKey, sourceCluster, targetCluster],
  );

  const { data, error, loaded, loading } = useConsoleFetch<CclmCaExchangeResponse>(
    requestURL,
    undefined,
    {
      ...requestInit,
      refreshKey: requestKey,
    },
  );

  useEffect(() => {
    setRequestedPair(null);
    setRequestKey((currentRequestKey) => currentRequestKey + 1);
    setRouteError(null);
    setClearKubevirtCA(false);
  }, [sourceCluster, targetCluster]);

  const exchange = useCallback((): void => {
    if (!sourceCluster || !targetCluster) return;

    if (!advisorBaseURL) {
      if (!isAdvisorRouteLoaded) return;
      setRouteError(new Error('The migration advisor route is not available.'));
      return;
    }

    setRouteError(null);
    exchangeBodyRef.current = JSON.stringify({
      clusterA: sourceCluster,
      clusterB: targetCluster,
      ...(clearKubevirtCA ? { clearKubevirtCA: true } : {}),
    });
    setRequestedPair({ sourceCluster, targetCluster });
    setRequestKey((currentRequestKey) => currentRequestKey + 1);
  }, [advisorBaseURL, clearKubevirtCA, isAdvisorRouteLoaded, sourceCluster, targetCluster]);

  const requestError = routeError ?? error ?? null;
  const getState = (): CclmCaExchangeState => {
    if (routeError) return 'failure';
    if (loading) return 'loading';
    if (loaded) return getExchangeState(data);
    return 'idle';
  };

  const state = getState();

  return {
    clearKubevirtCA,
    error: requestError,
    exchange,
    isExchanging: loading,
    isReady: data?.status === 'success',
    response: data ?? null,
    setClearKubevirtCA,
    state,
  };
};

export default useCaExchange;
