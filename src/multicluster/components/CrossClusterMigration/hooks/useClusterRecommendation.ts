import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { consoleFetch } from '@openshift-console/dynamic-plugin-sdk';

import { type MigrationTargetResponse } from './useClusterRecommendationTypes';

type VMQueryParams = {
  cluster: string;
  vmName: string;
  vmNamespace: string;
};

type UseClusterRecommendation = {
  data: MigrationTargetResponse | null;
  error: Error | null;
  fetchRecommendation: () => void;
  loaded: boolean;
  loading: boolean;
};

const hasRequiredParams = (cluster: string, vmName: string, vmNamespace: string): boolean =>
  Boolean(cluster && vmName && vmNamespace);

const buildURL = (
  proxyBase: string,
  cluster: string,
  vmName: string,
  vmNamespace: string,
): string => {
  const queryParams = new URLSearchParams({
    cluster,
    vmName,
    vmNamespace,
  });
  return `${proxyBase}/api/v1/migration-targets?${queryParams.toString()}`;
};

const useClusterRecommendation = (
  advisorBaseURL: null | string,
  params: VMQueryParams,
): UseClusterRecommendation => {
  const [data, setData] = useState<MigrationTargetResponse | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [triggered, setTriggered] = useState(false);

  const requestGenerationRef = useRef(0);
  const lastFetchedURLRef = useRef<null | string>(null);

  useEffect(() => {
    return (): void => {
      requestGenerationRef.current += 1;
    };
  }, []);

  const { cluster, vmName, vmNamespace } = params;
  const url = useMemo(() => {
    if (!advisorBaseURL || !hasRequiredParams(cluster, vmName, vmNamespace)) return null;
    return buildURL(advisorBaseURL, cluster, vmName, vmNamespace);
  }, [advisorBaseURL, cluster, vmName, vmNamespace]);

  const fetchRecommendation = useCallback((): void => {
    setTriggered(true);
    if (!url) return;

    const requestGeneration = (requestGenerationRef.current += 1);
    lastFetchedURLRef.current = url;

    const isCurrentRequest = (): boolean => requestGenerationRef.current === requestGeneration;

    setData(null);
    setError(null);
    setLoaded(false);
    setLoading(true);

    const request = async (): Promise<void> => {
      try {
        const response = await consoleFetch(url);
        const payload = (await response.json().catch(() => undefined)) as
          | MigrationTargetResponse
          | undefined;

        if (!isCurrentRequest()) return;

        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }

        if (!payload) {
          throw new Error('Invalid cluster recommendation response');
        }

        setData(payload);
        setError(null);
        setLoaded(true);
      } catch (requestError) {
        if (!isCurrentRequest()) return;

        setData(null);
        setError(requestError instanceof Error ? requestError : new Error(String(requestError)));
        setLoaded(true);
      } finally {
        if (isCurrentRequest()) {
          setLoading(false);
        }
      }
    };

    void request();
  }, [url]);

  useEffect(() => {
    if (!triggered) return;

    if (url && lastFetchedURLRef.current !== url) {
      fetchRecommendation();
      return;
    }

    if (!url && lastFetchedURLRef.current !== null) {
      requestGenerationRef.current += 1;
      lastFetchedURLRef.current = null;
      setData(null);
      setError(null);
      setLoaded(false);
      setLoading(false);
    }
  }, [fetchRecommendation, triggered, url]);

  return { data, error, fetchRecommendation, loaded, loading };
};

export default useClusterRecommendation;
