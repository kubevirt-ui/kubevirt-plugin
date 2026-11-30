import { ALL_CLUSTERS_KEY } from '@kubevirt-utils/hooks/constants';
import { vmimStatuses } from '@kubevirt-utils/resources/vmim/statuses';
import { getNamespacePathSegment } from '@kubevirt-utils/utils/utils';
import { FLEET_COMPUTE_MIGRATIONS_PATH } from '@multicluster/constants';
import { buildStatusFilterPath } from '@virtualmachines/list/components/OverviewTab/widgets/MigrationsWidget/utils/migrationStatusConstants';

import { COMPUTE_MIGRATIONS_PAGE_PATH } from '../constants';

export const buildComputeMigrationsPagePath = (
  activeNamespace: string,
  cluster?: null | string,
): string => {
  const namespacePath = getNamespacePathSegment(activeNamespace);
  if (!cluster) return `/k8s/${namespacePath}/${COMPUTE_MIGRATIONS_PAGE_PATH}`;

  const clusterPath = cluster === ALL_CLUSTERS_KEY ? cluster : `cluster/${cluster}`;
  return `${FLEET_COMPUTE_MIGRATIONS_PATH}/${clusterPath}/${namespacePath}`;
};

export const buildComputeMigrationsFailedFilterPath = (activeNamespace: string): string =>
  buildStatusFilterPath(buildComputeMigrationsPagePath(activeNamespace), [vmimStatuses.Failed]);
