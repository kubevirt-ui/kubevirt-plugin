import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { ALL_CLUSTERS_KEY, ALL_NAMESPACES_SESSION_KEY } from '@kubevirt-utils/hooks/constants';

import { buildComputeMigrationsPagePath } from '../../../../../migrations/utils/computeMigrationsUrls';
import { getClusters, getNamespaces } from './utils';

export const buildBulkComputeMigrationsPath = (
  vms: V1VirtualMachine[],
  activeNamespace: string,
  cluster?: null | string,
): string => {
  const clusters = getClusters(vms);
  const namespaces = getNamespaces(vms);
  const selectedCluster = clusters.length > 1 ? ALL_CLUSTERS_KEY : (clusters[0] ?? cluster);
  const singleNamespace = namespaces.length === 1 ? namespaces[0] : undefined;
  const selectedNamespace =
    selectedCluster === ALL_CLUSTERS_KEY
      ? ALL_NAMESPACES_SESSION_KEY
      : (singleNamespace ?? activeNamespace);

  return buildComputeMigrationsPagePath(selectedNamespace, selectedCluster);
};
