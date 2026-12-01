import { useEffect, useMemo, useState } from 'react';

import { ProjectModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import useDeepCompareMemoize from '@kubevirt-utils/hooks/useDeepCompareMemoize/useDeepCompareMemoize';
import { isSystemNamespace } from '@kubevirt-utils/resources/namespace/helper';
import { getName } from '@kubevirt-utils/resources/shared';
import useK8sBaseAPIPath from '@multicluster/hooks/useK8sBaseAPIPath';
import { consoleFetch, type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

type ProjectsResponse = {
  items?: K8sResourceCommon[];
};

type UseProjects = (
  cluster?: string,
  onlyUserProjects?: boolean,
) => [projectNames: string[], loaded: boolean, error: Error | undefined];

const PROJECT_REFRESH_INTERVAL_MS = 30_000;

const fetchProjects = async (url: string): Promise<K8sResourceCommon[]> => {
  const response = await consoleFetch(url);

  if (!response.ok) {
    throw new Error(`Failed to load projects: ${response.status} ${response.statusText}`);
  }

  const json = (await response.json()) as ProjectsResponse;
  return json.items ?? [];
};

const useProjects: UseProjects = (cluster, onlyUserProjects = false) => {
  const [baseK8sPath, baseK8sPathLoaded] = useK8sBaseAPIPath(cluster);
  const [projectsData, setProjectsData] = useState<K8sResourceCommon[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<Error | undefined>();

  const memoizedBaseK8sPath = useDeepCompareMemoize(baseK8sPath);
  const projectURL = useMemo(() => {
    if (!baseK8sPathLoaded || !memoizedBaseK8sPath) return null;

    const apiPrefix =
      ProjectModel.apiGroup === 'core' || !ProjectModel.apiGroup
        ? '/api'
        : `/apis/${ProjectModel.apiGroup}`;

    return `${memoizedBaseK8sPath}${apiPrefix}/${ProjectModel.apiVersion}/${ProjectModel.plural}`;
  }, [baseK8sPathLoaded, memoizedBaseK8sPath]);

  useEffect(() => {
    if (!projectURL) {
      setProjectsData([]);
      setLoaded(false);
      setError(undefined);
      return;
    }

    let canceled = false;
    let requestInFlight = false;

    const fetchData = async (isInitialLoad: boolean): Promise<void> => {
      if (canceled || requestInFlight) return;

      requestInFlight = true;

      if (isInitialLoad) {
        setProjectsData([]);
        setLoaded(false);
        setError(undefined);
      }

      try {
        const items = await fetchProjects(projectURL);

        if (canceled) return;

        setProjectsData(items);
        setLoaded(true);
        setError(undefined);
      } catch (fetchError) {
        if (canceled) return;

        if (isInitialLoad) {
          setProjectsData([]);
        }
        setError(fetchError instanceof Error ? fetchError : new Error(String(fetchError)));
        setLoaded(true);
      } finally {
        requestInFlight = false;
      }
    };

    void fetchData(true);

    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchData(false);
      }
    }, PROJECT_REFRESH_INTERVAL_MS);

    return (): void => {
      canceled = true;
      window.clearInterval(refreshInterval);
    };
  }, [projectURL]);

  const projectsNames = useMemo(
    () =>
      projectsData
        .map(getName)
        .filter((projectName): projectName is string => Boolean(projectName)),
    [projectsData],
  );

  const filteredProjectsData = useMemo(() => {
    return onlyUserProjects
      ? projectsNames.filter((projectName) => !isSystemNamespace(projectName))
      : projectsNames;
  }, [projectsNames, onlyUserProjects]);

  const sortedProjectsNames = useMemo(
    () => [...filteredProjectsData].sort((a, b) => a.localeCompare(b)),
    [filteredProjectsData],
  );

  return [sortedProjectsNames, loaded, error];
};

export default useProjects;
