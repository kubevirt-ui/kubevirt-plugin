import { useMemo } from 'react';

import { RoleModel, ServiceAccountModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type IoK8sApiRbacV1ClusterRoleBinding } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';

import useCheckupsPermissionsResources from '../../../utils/hooks/useCheckupsPermissionsResources';
import { findObjectByName } from '../../../utils/utils';
import {
  SELF_VALIDATION_CLUSTER_ROLE_BINDING,
  SELF_VALIDATION_ROLE,
  SELF_VALIDATION_SA,
} from '../../utils/rbacConstants';

const useCheckupsSelfValidationPermissions = (): {
  clusterRoleBinding: IoK8sApiRbacV1ClusterRoleBinding | undefined;
  isPermitted: boolean;
  isPermittedToInstall: boolean;
  loadError: Error | null;
  loading: boolean;
} => {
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

  const clusterRoleBinding = useMemo(() => {
    const crb = findObjectByName(clusterRoleBindings, SELF_VALIDATION_CLUSTER_ROLE_BINDING);
    const hasSubjectForNamespace = crb?.subjects?.some(
      (subject) =>
        subject?.kind === ServiceAccountModel.kind &&
        subject?.name === SELF_VALIDATION_SA &&
        subject?.namespace === namespace,
    );
    return hasSubjectForNamespace ? crb : undefined;
  }, [clusterRoleBindings, namespace]);

  const isServiceAccount = useMemo(
    () => findObjectByName(serviceAccounts, SELF_VALIDATION_SA),
    [serviceAccounts],
  );

  const isRole = useMemo(() => findObjectByName(roles, SELF_VALIDATION_ROLE), [roles]);

  // Validate that the RoleBinding both targets the expected Role and includes the expected SA.
  const isRoleBinding = useMemo(() => {
    const roleBinding = findObjectByName(roleBindings, SELF_VALIDATION_ROLE);
    const bindsExpectedRole =
      roleBinding?.roleRef?.kind === RoleModel.kind &&
      roleBinding?.roleRef?.name === SELF_VALIDATION_ROLE;
    const bindsExpectedSA = roleBinding?.subjects?.some(
      (subject) =>
        subject?.kind === ServiceAccountModel.kind &&
        subject?.name === SELF_VALIDATION_SA &&
        subject?.namespace === namespace,
    );
    return bindsExpectedRole && bindsExpectedSA ? roleBinding : undefined;
  }, [roleBindings, namespace]);

  return {
    clusterRoleBinding,
    isPermitted: Boolean(isServiceAccount && isRole && isRoleBinding && clusterRoleBinding),
    isPermittedToInstall,
    loadError,
    loading,
  };
};

export default useCheckupsSelfValidationPermissions;
