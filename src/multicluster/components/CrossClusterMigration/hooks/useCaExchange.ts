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
  requestId: number;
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
  const [committedResponse, setCommittedResponse] = useState<CclmCaExchangeResponse | null>(null);
  const [committedFetchError, setCommittedFetchError] = useState<Error | null>(null);
  const exchangeBodyRef = useRef('');
  const exchangeRequestIdRef = useRef(0);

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
    exchangeRequestIdRef.current += 1;
    setRequestedPair(null);
    setRequestKey((currentRequestKey) => currentRequestKey + 1);
    setRouteError(null);
    setClearKubevirtCA(false);
    setCommittedResponse(null);
    setCommittedFetchError(null);
    exchangeBodyRef.current = '';
  }, [sourceCluster, targetCluster]);

  useEffect(() => {
    if (!advisorBaseURL) {
      setRequestedPair(null);
    }
  }, [advisorBaseURL]);

  useEffect(() => {
    if (!requestedPair || loading || !loaded) {
      return;
    }
    if (requestedPair.requestId !== exchangeRequestIdRef.current) {
      return;
    }

    if (error) {
      setCommittedFetchError(error);
      setCommittedResponse(null);
    } else if (data !== undefined) {
      setCommittedResponse(data);
      setCommittedFetchError(null);
    }

    setRequestedPair(null);
    exchangeBodyRef.current = '';
  }, [data, error, loaded, loading, requestedPair]);

  const exchange = useCallback((): void => {
    if (!sourceCluster || !targetCluster) return;

    if (!advisorBaseURL) {
      if (!isAdvisorRouteLoaded) return;
      setRouteError(new Error('The migration advisor route is not available.'));
      return;
    }

    const requestId = exchangeRequestIdRef.current + 1;
    exchangeRequestIdRef.current = requestId;

    setRouteError(null);
    setCommittedFetchError(null);
    exchangeBodyRef.current = JSON.stringify({
      clusterA: sourceCluster,
      clusterB: targetCluster,
      ...(clearKubevirtCA ? { clearKubevirtCA: true } : {}),
    });
    setRequestedPair({ requestId, sourceCluster, targetCluster });
    setRequestKey((currentRequestKey) => currentRequestKey + 1);
  }, [advisorBaseURL, clearKubevirtCA, isAdvisorRouteLoaded, sourceCluster, targetCluster]);

  const response = data ?? committedResponse;
  const requestError = routeError ?? error ?? committedFetchError ?? null;
  const getState = (): CclmCaExchangeState => {
    if (routeError) return 'failure';
    if (loading) return 'loading';
    if (response) return getExchangeState(response);
    if (requestError) return 'failure';
    return 'idle';
  };

  const state = getState();

  return {
    clearKubevirtCA,
    error: requestError,
    exchange,
    isExchanging: loading,
    isReady: response?.status === 'success',
    response,
    setClearKubevirtCA,
    state,
  };
};

export default useCaExchange;