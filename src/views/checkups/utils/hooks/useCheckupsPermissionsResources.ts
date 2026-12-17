import {
  ClusterRoleBindingModel,
  modelToGroupVersionKind,
  RoleBindingModel,
  RoleModel,
  ServiceAccountModel,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  type IoK8sApiCoreV1ServiceAccount,
  type IoK8sApiRbacV1ClusterRoleBinding,
  type IoK8sApiRbacV1Role,
  type IoK8sApiRbacV1RoleBinding,
} from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { ALL_NAMESPACES_SESSION_KEY } from '@kubevirt-utils/hooks/constants';
import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import useKubevirtWatchResource from '@kubevirt-utils/hooks/useKubevirtWatchResource/useKubevirtWatchResource';
import useSelectedCluster from '@kubevirt-utils/hooks/useSelectedCluster';
import { isForbiddenError } from '@kubevirt-utils/resources/errorStatusChecks';
import { useFleetAccessReview } from '@stolostron/multicluster-sdk';

type UseCheckupsPermissionsResourcesResult = {
  clusterRoleBindings: IoK8sApiRbacV1ClusterRoleBinding[];
  isPermittedToInstall: boolean;
  loadError: Error | null;
  loading: boolean;
  namespace: string;
  roleBindings: IoK8sApiRbacV1RoleBinding[];
  roles: IoK8sApiRbacV1Role[];
  serviceAccounts: IoK8sApiCoreV1ServiceAccount[];
};

/**
 * Watches the RBAC resources (ServiceAccount, Role, RoleBinding, ClusterRoleBinding) that every
 * checkup needs to decide whether its permissions are installed, and checks whether the user may
 * create a ClusterRoleBinding (install). Shared by the storage and self-validation permission hooks
 * so the loading/error handling stays in one place.
 */
const useCheckupsPermissionsResources = (): UseCheckupsPermissionsResourcesResult => {
  const namespace = useActiveNamespace();
  const cluster = useSelectedCluster();
  const isAllNamespace = namespace === ALL_NAMESPACES_SESSION_KEY;

  const [serviceAccounts, serviceAccountsLoaded, serviceAccountsError] = useKubevirtWatchResource<
    IoK8sApiCoreV1ServiceAccount[]
  >(
    !isAllNamespace && {
      cluster,
      groupVersionKind: modelToGroupVersionKind(ServiceAccountModel),
      isList: true,
      namespace,
    },
  );

  const [roles, rolesLoaded, rolesError] = useKubevirtWatchResource<IoK8sApiRbacV1Role[]>(
    !isAllNamespace && {
      cluster,
      groupVersionKind: modelToGroupVersionKind(RoleModel),
      isList: true,
      namespace,
    },
  );

  const [roleBindings, roleBindingsLoaded, roleBindingsError] = useKubevirtWatchResource<
    IoK8sApiRbacV1RoleBinding[]
  >(
    !isAllNamespace && {
      cluster,
      groupVersionKind: modelToGroupVersionKind(RoleBindingModel),
      isList: true,
      namespace,
    },
  );

  const [clusterRoleBindings, clusterRoleBindingsLoaded, clusterRoleBindingsError] =
    useKubevirtWatchResource<IoK8sApiRbacV1ClusterRoleBinding[]>(
      !isAllNamespace && {
        cluster,
        groupVersionKind: modelToGroupVersionKind(ClusterRoleBindingModel),
        isList: true,
      },
    );

  // Use the public useFleetAccessReview hook to check ClusterRoleBinding create permission.
  // Passes cluster so the SAR targets the correct managed cluster.
  const [canCreateClusterRoleBinding, checkingPermissions] = useFleetAccessReview({
    cluster,
    group: ClusterRoleBindingModel.apiGroup,
    resource: ClusterRoleBindingModel.plural,
    verb: 'create',
  });

  // A watch that errored (e.g. no permission to list the resource) counts as settled, so users
  // without that permission do not get an endless loading state.
  const serviceAccountsSettled = serviceAccountsLoaded || Boolean(serviceAccountsError);
  const rolesSettled = rolesLoaded || Boolean(rolesError);
  const roleBindingsSettled = roleBindingsLoaded || Boolean(roleBindingsError);
  const clusterRoleBindingsSettled = clusterRoleBindingsLoaded || Boolean(clusterRoleBindingsError);

  return {
    clusterRoleBindings: clusterRoleBindings ?? [],
    isPermittedToInstall: !isAllNamespace && canCreateClusterRoleBinding,
    // A forbidden RBAC read is expected for project users; it isn't a checkup list error.
    loadError:
      [serviceAccountsError, rolesError, roleBindingsError, clusterRoleBindingsError].find(
        (error) => error && !isForbiddenError(error),
      ) ?? null,
    loading:
      checkingPermissions ||
      !(
        serviceAccountsSettled &&
        rolesSettled &&
        roleBindingsSettled &&
        clusterRoleBindingsSettled
      ),
    namespace,
    roleBindings: roleBindings ?? [],
    roles: roles ?? [],
    serviceAccounts: serviceAccounts ?? [],
  };
};

export default useCheckupsPermissionsResources;
