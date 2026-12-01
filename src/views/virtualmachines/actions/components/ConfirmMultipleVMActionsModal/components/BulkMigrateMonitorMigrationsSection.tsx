import { type FC, useMemo } from 'react';
import { Trans } from 'react-i18next';
import { Link } from 'react-router';
import { buildComputeMigrationsPagePath } from 'src/views/migrations/utils/computeMigrationsUrls';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { ALL_CLUSTERS_KEY, ALL_NAMESPACES_SESSION_KEY } from '@kubevirt-utils/hooks/constants';
import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useActiveClusterParam from '@multicluster/hooks/useActiveClusterParam';
import { StackItem } from '@patternfly/react-core';

import { getClusters, getNamespaces } from '../utils/utils';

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

  const computeMigrationsPath = useMemo(() => {
    const clusters = getClusters(vms);
    const namespaces = getNamespaces(vms);
    const selectedCluster = clusters.length > 1 ? ALL_CLUSTERS_KEY : (clusters[0] ?? cluster);
    const singleNamespace = namespaces.length === 1 ? namespaces[0] : undefined;
    const selectedNamespace =
      selectedCluster === ALL_CLUSTERS_KEY
        ? ALL_NAMESPACES_SESSION_KEY
        : (singleNamespace ?? activeNamespace);

    return buildComputeMigrationsPagePath(selectedNamespace, selectedCluster);
  }, [activeNamespace, cluster, vms]);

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
