import { useMemo } from 'react';

import useProjectResources from '@kubevirt-utils/hooks/useProjectResources';
import { isSystemNamespace } from '@kubevirt-utils/resources/namespace/helper';
import { getName } from '@kubevirt-utils/resources/shared/metadata';

type UseProjects = (
  cluster?: string,
  onlyUserProjects?: boolean,
) => [projectNames: string[], loaded: boolean, error: Error | undefined];

const useProjects: UseProjects = (cluster, onlyUserProjects = false) => {
  const [projects, loaded, error] = useProjectResources(cluster, onlyUserProjects);

  const projectNames = useMemo(
    () =>
      (projects ?? [])
        .map((project) => getName(project))
        .filter((projectName): projectName is string => Boolean(projectName))
        .filter((projectName) => !onlyUserProjects || !isSystemNamespace(projectName))
        .sort((projectNameA, projectNameB) => projectNameA.localeCompare(projectNameB)),
    [projects, onlyUserProjects],
  );

  return [projectNames, loaded, error];
};

export default useProjects;
