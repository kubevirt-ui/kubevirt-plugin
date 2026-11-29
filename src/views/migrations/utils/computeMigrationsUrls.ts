import { COMPUTE_MIGRATIONS_PAGE_PATH } from 'src/views/migrations/constants';

import { vmimStatuses } from '@kubevirt-utils/resources/vmim/statuses';
import { getNamespacePathSegment } from '@kubevirt-utils/utils/utils';
import { buildStatusFilterPath } from '@virtualmachines/list/components/OverviewTab/widgets/MigrationsWidget/utils/migrationStatusConstants';

export const buildComputeMigrationsPagePath = (activeNamespace: string): string =>
  `/k8s/${getNamespacePathSegment(activeNamespace)}/${COMPUTE_MIGRATIONS_PAGE_PATH}`;

export const buildComputeMigrationsFailedFilterPath = (activeNamespace: string): string =>
  buildStatusFilterPath(buildComputeMigrationsPagePath(activeNamespace), [vmimStatuses.Failed]);
