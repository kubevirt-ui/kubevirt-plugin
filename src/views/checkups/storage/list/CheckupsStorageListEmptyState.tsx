import type { FC } from 'react';
import { useState } from 'react';

import type { IoK8sApiRbacV1ClusterRoleBinding } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import { default as useKubevirtToast } from '@kubevirt-utils/hooks/useKubevirtToast/useKubevirtToast';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useClusterParam from '@multicluster/hooks/useClusterParam';

import CheckupsEmptyState from '../../components/CheckupsEmptyState/CheckupsEmptyState';
import { CHECKUP_URLS } from '../../utils/constants';
import { installOrRemoveCheckupsStoragePermissions } from '../utils/storagePermissions';

type CheckupsStorageListEmptyStateProps = {
  clusterRoleBinding: IoK8sApiRbacV1ClusterRoleBinding;
  isPermitted: boolean;
  isPermittedToInstall: boolean;
  loadingPermissions: boolean;
};

const CheckupsStorageListEmptyState: FC<CheckupsStorageListEmptyStateProps> = ({
  clusterRoleBinding,
  isPermitted,
  isPermittedToInstall,
  loadingPermissions,
}) => {
  const { t } = useKubevirtTranslation();
  const { addDangerToast } = useKubevirtToast();
  const namespace = useActiveNamespace();
  const cluster = useClusterParam();
  const [isLoading, setIsLoading] = useState<boolean>();

  return (
    <CheckupsEmptyState
      checkupType={CHECKUP_URLS.STORAGE}
      isLoading={isLoading || loadingPermissions}
      isPermitted={isPermitted}
      namespace={namespace}
      permissionsButtonProps={{
        isDisabled: !isPermittedToInstall,
        onClick: async () => {
          setIsLoading(true);
          try {
            await installOrRemoveCheckupsStoragePermissions(
              namespace,
              cluster,
              isPermitted,
              clusterRoleBinding,
            );
          } catch (error) {
            addDangerToast({
              content: (error as Error)?.message,
              title: t('Failed to install storage checkup permissions'),
            });
          } finally {
            setIsLoading(false);
          }
        },
      }}
    />
  );
};

export default CheckupsStorageListEmptyState;
