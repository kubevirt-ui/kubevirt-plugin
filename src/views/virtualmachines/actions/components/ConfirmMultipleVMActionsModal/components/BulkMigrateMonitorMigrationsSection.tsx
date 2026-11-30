import { type FC, useMemo } from 'react';
import { Trans } from 'react-i18next';
import { Link } from 'react-router';
import { buildComputeMigrationsPagePath } from 'src/views/migrations/utils/computeMigrationsUrls';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { useActiveNamespace } from '@openshift-console/dynamic-plugin-sdk';
import { StackItem } from '@patternfly/react-core';

type BulkMigrateMonitorMigrationsSectionProps = {
  onClose: () => void;
};

const BulkMigrateMonitorMigrationsSection: FC<BulkMigrateMonitorMigrationsSectionProps> = ({
  onClose,
}) => {
  const { t } = useKubevirtTranslation();
  const [activeNamespace] = useActiveNamespace();

  const computeMigrationsPath = useMemo(
    () => buildComputeMigrationsPagePath(activeNamespace),
    [activeNamespace],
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
