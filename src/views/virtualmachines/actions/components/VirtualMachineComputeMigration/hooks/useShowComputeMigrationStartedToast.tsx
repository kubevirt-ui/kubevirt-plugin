import { useCallback } from 'react';
import { useNavigate } from 'react-router';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import useKubevirtToast from '@kubevirt-utils/hooks/useKubevirtToast';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getCluster } from '@multicluster/helpers/selectors';
import useActiveClusterParam from '@multicluster/hooks/useActiveClusterParam';

import { buildComputeMigrationsPagePath } from '../../../../../migrations/utils/computeMigrationsUrls';
import { buildBulkComputeMigrationsPath } from '../../ConfirmMultipleVMActionsModal/utils/buildBulkComputeMigrationsPath';
import ComputeMigrationStartedToastContent from '../components/ComputeMigrationStartedToastContent';

type ComputeMigrationStartedToastTarget = V1VirtualMachine | V1VirtualMachine[];

const resolveComputeMigrationsPath = (
  target: ComputeMigrationStartedToastTarget,
  activeNamespace: string,
  cluster?: null | string,
): string | undefined => {
  if (Array.isArray(target)) {
    if (target.length === 0) {
      return undefined;
    }
    return buildBulkComputeMigrationsPath(target, activeNamespace, cluster);
  }

  const namespace = getNamespace(target);
  if (!namespace) {
    return undefined;
  }

  return buildComputeMigrationsPagePath(namespace, getCluster(target));
};

const useShowComputeMigrationStartedToast = (): ((
  target: ComputeMigrationStartedToastTarget,
) => void) => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();
  const { addInfoToast, removeToast } = useKubevirtToast();
  const activeNamespace = useActiveNamespace();
  const cluster = useActiveClusterParam();

  return useCallback(
    (target: ComputeMigrationStartedToastTarget): void => {
      const path = resolveComputeMigrationsPath(target, activeNamespace, cluster);
      if (!path) {
        return;
      }

      const toastId = addInfoToast({
        content: (
          <ComputeMigrationStartedToastContent
            onOpen={() => {
              navigate(path);
              removeToast(toastId);
            }}
          />
        ),
        persistInDrawer: false,
        title: t('Migration has started'),
      });
    },
    [activeNamespace, addInfoToast, cluster, navigate, removeToast, t],
  );
};

export default useShowComputeMigrationStartedToast;
