import { useCallback, useEffect, useRef, useState } from 'react';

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
  clearKubevirtCA: boolean;
  error: Error | null;
  exchange: () => void;
  isExchanging: boolean;
  isReady: boolean;
  response: CclmCaExchangeResponse | null;
  setClearKubevirtCA: (value: boolean) => void;
  state: CclmCaExchangeState;
};

const CA_EXCHANGE_PATH = '/api/v1/proxy-cclm/ca-exchange';

const getExchangeState = (response: CclmCaExchangeResponse | undefined): CclmCaExchangeState => {
  if (response?.status === 'failed') return 'failure';
  if (response?.status === 'partial' || response?.warnings?.length) return 'warning';
  if (response?.status === 'success') return 'success';
  return 'failure';
};

const deriveCaExchangeState = (
  error: Error | null,
  isExchanging: boolean,
  response: CclmCaExchangeResponse | null,
): CclmCaExchangeState => {
  if (error) return 'failure';
  if (isExchanging) return 'loading';
  if (response) return getExchangeState(response);
  return 'idle';
};

const postCaExchange = async (
  advisorBaseURL: string,
  sourceCluster: string,
  targetCluster: string,
  clearKubevirtCA: boolean,
): Promise<CclmCaExchangeResponse | null> => {
  const url = `${advisorBaseURL}${CA_EXCHANGE_PATH}`;
  const body = JSON.stringify({
    clusterA: sourceCluster,
    clusterB: targetCluster,
    ...(clearKubevirtCA ? { clearKubevirtCA: true } : {}),
  });

  const res = await consoleFetch(
    url,
    {
      body,
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    },
    undefined,
  );
  const payload: unknown = await res.json().catch(() => undefined);

  if (!res.ok) {
    const message =
      (payload as { message?: string } | undefined)?.message ?? `Request failed with ${res.status}`;
    throw new Error(message);
  }

  return (payload as CclmCaExchangeResponse) ?? null;
};

const useCaExchange = (
  advisorBaseURL: null | string,
  isAdvisorRouteLoaded: boolean,
  sourceCluster: string,
  targetCluster: string,
): UseCaExchange => {
  const [clearKubevirtCA, setClearKubevirtCA] = useState(false);
  const [isExchanging, setIsExchanging] = useState(false);
  const [response, setResponse] = useState<CclmCaExchangeResponse | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    requestIdRef.current += 1;
    setClearKubevirtCA(false);
    setIsExchanging(false);
    setResponse(null);
    setError(null);

    return (): void => {
      requestIdRef.current += 1;
    };
  }, [sourceCluster, targetCluster]);

  const exchange = useCallback((): void => {
    if (!sourceCluster || !targetCluster) return;

    if (!advisorBaseURL) {
      if (!isAdvisorRouteLoaded) return;
      setError(new Error('The migration advisor route is not available.'));
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setError(null);
    setResponse(null);
    setIsExchanging(true);

    postCaExchange(advisorBaseURL, sourceCluster, targetCluster, clearKubevirtCA)
      .then((data) => {
        if (requestId === requestIdRef.current) setResponse(data);
      })
      .catch((requestError: unknown) => {
        if (requestId !== requestIdRef.current) return;
        setError(requestError instanceof Error ? requestError : new Error(String(requestError)));
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setIsExchanging(false);
      });
  }, [advisorBaseURL, clearKubevirtCA, isAdvisorRouteLoaded, sourceCluster, targetCluster]);

  return {
    clearKubevirtCA,
    error,
    exchange,
    isExchanging,
    isReady: response?.status === 'success',
    response,
    setClearKubevirtCA,
    state: deriveCaExchangeState(error, isExchanging, response),
  };
};

export default useCaExchange;
