import { useMemo } from 'react';
import { findObjectByName } from 'src/views/checkups/utils/utils';

import { type IoK8sApiRbacV1ClusterRoleBinding } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';

import useCheckupsPermissionsResources from '../../../utils/hooks/useCheckupsPermissionsResources';
import {
  STORAGE_CHECKUP_ROLE,
  STORAGE_CHECKUP_SA,
  STORAGE_CLUSTER_ROLE_BINDING,
} from '../../utils/consts';

type UseCheckupsStoragePermissionsResult = {
  clusterRoleBinding: IoK8sApiRbacV1ClusterRoleBinding | undefined;
  isPermitted: boolean;
  isPermittedToInstall: boolean;
  loadError: Error | null;
  loading: boolean;
};

export const useCheckupsStoragePermissions = (): UseCheckupsStoragePermissionsResult => {
  const {
    clusterRoleBindings,
    isPermittedToInstall,
    loadError,
    loading,
    namespace,
    roleBindings,
    roles,
    serviceAccounts,
  } = useCheckupsPermissionsResources();

  // Raw ClusterRoleBinding found by name (not gated on this namespace's subject), so the install
  // knows the shared CRB already exists and must be appended to instead of recreated.
  const storageClusterRoleBindingResource = useMemo(
    () => findObjectByName(clusterRoleBindings, STORAGE_CLUSTER_ROLE_BINDING),
    [clusterRoleBindings],
  );

  const hasClusterRoleBindingSubject = useMemo(
    () =>
      Boolean(
        storageClusterRoleBindingResource?.subjects?.some(
          (subject) => subject?.namespace === namespace,
        ),
      ),
    [storageClusterRoleBindingResource, namespace],
  );

  const isConfigMapRole = useMemo(() => findObjectByName(roles, STORAGE_CHECKUP_ROLE), [roles]);

  const isConfigMapRoleBinding = useMemo(
    () => findObjectByName(roleBindings, STORAGE_CHECKUP_ROLE),
    [roleBindings],
  );

  const isServiceAccount = useMemo(
    () => findObjectByName(serviceAccounts, STORAGE_CHECKUP_SA),
    [serviceAccounts],
  );

  return {
    clusterRoleBinding: storageClusterRoleBindingResource,
    isPermitted: Boolean(
      isServiceAccount && isConfigMapRole && isConfigMapRoleBinding && hasClusterRoleBindingSubject,
    ),
    isPermittedToInstall,
    loadError,
    loading,
  };
};
