import { useMemo } from 'react';

import { modelToGroupVersionKind, ProjectModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { isSystemNamespace } from '@kubevirt-utils/resources/namespace/helper';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { universalComparator } from '@kubevirt-utils/utils/sortingUtils';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

type UseProjectResources = (
  cluster?: string,
  onlyUserProjects?: boolean,
) => [K8sResourceCommon[], boolean, Error];

const useProjectResources: UseProjectResources = (cluster, onlyUserProjects = false) => {
  const [projects, loaded, error] = useK8sWatchData<K8sResourceCommon[]>({
    cluster,
    groupVersionKind: modelToGroupVersionKind(ProjectModel),
    isList: true,
    namespaced: false,
  });

  const filteredProjects = useMemo(() => {
    return onlyUserProjects
      ? projects?.filter((project) => !isSystemNamespace(getName(project)))
      : projects;
  }, [projects, onlyUserProjects]);

  const sortedProjects = useMemo(
    () => filteredProjects?.toSorted((a, b) => universalComparator(getName(a), getName(b))),
    [filteredProjects],
  );

  return [sortedProjects, loaded, error];
};

export default useProjectResources;
