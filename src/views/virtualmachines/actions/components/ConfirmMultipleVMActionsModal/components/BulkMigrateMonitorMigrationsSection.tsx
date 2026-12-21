import { type FC, useMemo } from 'react';
import { Trans } from 'react-i18next';
import { Link } from 'react-router';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useActiveClusterParam from '@multicluster/hooks/useActiveClusterParam';
import { StackItem } from '@patternfly/react-core';

import { buildBulkComputeMigrationsPath } from '../utils/buildBulkComputeMigrationsPath';

type BulkMigrateMonitorMigrationsSectionProps = {
  onClose: () => void;
  vms: V1VirtualMachine[];
};

const BulkMigrateMonitorMigrationsSection: FC<BulkMigrateMonitorMigrationsSectionProps> = ({
  onClose,
  vms,
}) => {
  const { t } = useKubevirtTranslation();
  const activeNamespace = useActiveNamespace();
  const cluster = useActiveClusterParam();

  const computeMigrationsPath = useMemo(
    () => buildBulkComputeMigrationsPath(vms, activeNamespace, cluster),
    [activeNamespace, cluster, vms],
  );

  return (
    <StackItem data-test="bulk-migrate-monitor-migrations">
      <Trans t={t}>
        To monitor the migration process,{' '}
        <Link
          data-test="bulk-migrate-monitor-migrations-link"
          onClick={onClose}
          to={computeMigrationsPath}
        >
          click here
        </Link>
      </Trans>
    </StackItem>
  );
};

export default BulkMigrateMonitorMigrationsSection;
