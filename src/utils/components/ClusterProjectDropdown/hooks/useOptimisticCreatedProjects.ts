import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ensureAndRefreshAllowedNamespace } from '@kubevirt-utils/hooks/useAllowedNamespaces/allowedNamespacesFetchSignal';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isDNS1123Label } from '@kubevirt-utils/utils/validation';
import type { K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

import {
  appendCreatedProject,
  getCreatedProjectAccessReview,
  isCreatedProjectOnDropdownCluster,
  mergeNamespacesWithCreated,
  pruneExtraProjects,
} from '../utils';

export type NamespaceDropdownProjectCreatedHandler = (project: K8sResourceCommon) => void;

type UseOptimisticCreatedProjectsArgs = {
  cluster?: string;
  namespaces: K8sResourceCommon[] | undefined;
  onProjectCreated?: NamespaceDropdownProjectCreatedHandler;
  projectAccessReview?: FleetAccessReviewResourceAttributes;
};

type UseOptimisticCreatedProjectsResult = {
  handleProjectCreated: NamespaceDropdownProjectCreatedHandler;
  namespacesWithCreated: K8sResourceCommon[] | null;
};

const useOptimisticCreatedProjects = ({
  cluster,
  namespaces,
  onProjectCreated,
  projectAccessReview,
}: UseOptimisticCreatedProjectsArgs): UseOptimisticCreatedProjectsResult => {
  const [extraProjects, setExtraProjects] = useState<K8sResourceCommon[]>([]);
  const extrasCluster = projectAccessReview?.cluster ?? cluster;
  const previousExtrasClusterRef = useRef(extrasCluster);

  const namespacesWithCreated = useMemo(
    () => mergeNamespacesWithCreated(namespaces, extraProjects),
    [extraProjects, namespaces],
  );

  const handleProjectCreated = useCallback<NamespaceDropdownProjectCreatedHandler>(
    (project) => {
      const projectName = getName(project);
      if (projectName && isDNS1123Label(projectName)) {
        if (isCreatedProjectOnDropdownCluster(project, cluster, projectAccessReview?.cluster)) {
          setExtraProjects((prev) => appendCreatedProject(prev, project));
        }

        if (projectAccessReview) {
          ensureAndRefreshAllowedNamespace(
            getCreatedProjectAccessReview(project, projectAccessReview),
            projectName,
          );
        }
      }

      onProjectCreated?.(project);
    },
    [cluster, onProjectCreated, projectAccessReview],
  );

  useEffect(() => {
    if (previousExtrasClusterRef.current === extrasCluster) {
      return;
    }

    previousExtrasClusterRef.current = extrasCluster;
    setExtraProjects([]);
  }, [extrasCluster]);

  useEffect(() => {
    setExtraProjects((prev) => pruneExtraProjects(prev, namespaces));
  }, [namespaces]);

  return { handleProjectCreated, namespacesWithCreated };
};

export default useOptimisticCreatedProjects;
