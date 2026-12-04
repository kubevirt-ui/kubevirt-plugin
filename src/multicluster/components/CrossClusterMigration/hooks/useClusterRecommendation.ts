import { useCallback, useMemo, useState } from 'react';

import useConsoleFetch from '@kubevirt-utils/hooks/useConsoleFetch';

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
  const [isRequested, setIsRequested] = useState(false);
  const [requestKey, setRequestKey] = useState(0);

  const { cluster, vmName, vmNamespace } = params;
  const url = useMemo(() => {
    if (!advisorBaseURL || !hasRequiredParams(cluster, vmName, vmNamespace)) return null;
    return buildURL(advisorBaseURL, cluster, vmName, vmNamespace);
  }, [advisorBaseURL, cluster, vmName, vmNamespace]);

  const requestURL = isRequested ? url : null;
  const { data, error, loaded, loading } = useConsoleFetch<MigrationTargetResponse>(
    requestURL,
    undefined,
    { refreshKey: requestKey },
  );

  const fetchRecommendation = useCallback((): void => {
    setIsRequested(true);
    setRequestKey((currentRequestKey) => currentRequestKey + 1);
  }, []);

  const requestError = useMemo(() => {
    if (error) return error;
    if (loaded && !data) return new Error('Invalid cluster recommendation response');
    return null;
  }, [data, error, loaded]);

  return {
    data: data ?? null,
    error: requestError,
    fetchRecommendation,
    loaded,
    loading,
  };
};

export default useClusterRecommendation;
