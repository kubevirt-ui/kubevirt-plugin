import { type FC, useMemo } from 'react';
import { useParams } from 'react-router';

import { MigrationPolicyModelGroupVersionKind } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1alpha1MigrationPolicy } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { default as useHideYamlTab } from '@kubevirt-utils/hooks/useHideYamlTab/useHideYamlTab';
import { removeYamlTabs } from '@kubevirt-utils/hooks/useHideYamlTab/utils';
import useKubevirtWatchResource from '@kubevirt-utils/hooks/useKubevirtWatchResource/useKubevirtWatchResource';
import useNamespaceParam from '@kubevirt-utils/hooks/useNamespaceParam';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import { HorizontalNav } from '@openshift-console/dynamic-plugin-sdk';

import MigrationPolicyDetailsNavTitle from './components/MigrationPolicyDetailsNavTitle/MigrationPolicyDetailsNavTitle';
import { useMigrationPolicyTabs } from './hooks/useMigrationPolicyTabs';

const MigrationPolicyDetailsNav: FC = () => {
  const cluster = useClusterParam();
  const namespace = useNamespaceParam();
  const { name } = useParams();

  const [migrationPolicy] = useKubevirtWatchResource<V1alpha1MigrationPolicy>({
    cluster,
    groupVersionKind: MigrationPolicyModelGroupVersionKind,
    name,
    namespace,
  });

  const pages = useMigrationPolicyTabs();
  const { hideYamlTab } = useHideYamlTab();
  const filteredPages = useMemo(() => removeYamlTabs(pages, hideYamlTab), [pages, hideYamlTab]);

  return (
    <>
      <MigrationPolicyDetailsNavTitle mp={migrationPolicy} />
      <HorizontalNav pages={filteredPages} resource={migrationPolicy} />
    </>
  );
};

export default MigrationPolicyDetailsNav;
