import {
  type IoK8sApiRbacV1ClusterRole,
  type IoK8sApiRbacV1PolicyRule,
  type IoK8sApiRbacV1Role,
} from '@kubevirt-ui-ext/kubevirt-api/kubernetes';

import {
  STORAGE_CHECKUP_CLUSTER_ROLE,
  STORAGE_CHECKUP_ROLE,
  STORAGE_CHECKUP_SA,
  STORAGE_CLUSTER_ROLE_BINDING,
} from './consts';

export const storageClusterRoleBinding = (namespace: string): Record<string, unknown> => ({
  apiVersion: 'rbac.authorization.k8s.io/v1',
  kind: 'ClusterRoleBinding',
  metadata: { name: STORAGE_CLUSTER_ROLE_BINDING },
  roleRef: {
    apiGroup: 'rbac.authorization.k8s.io',
    kind: 'ClusterRole',
    name: STORAGE_CHECKUP_CLUSTER_ROLE,
  },
  subjects: [{ kind: 'ServiceAccount', name: STORAGE_CHECKUP_SA, namespace }],
});

export const serviceAccountResource = (namespace: string): Record<string, unknown> => ({
  metadata: { name: STORAGE_CHECKUP_SA, namespace },
});

// Keep in sync with https://github.com/kiagnose/kubevirt-storage-checkup/blob/main/manifests/storage_checkup_permissions.yaml
// When the upstream Role changes, update these rules; existing Roles are patched on the next install.
export const STORAGE_CHECKUP_ROLE_RULES: IoK8sApiRbacV1PolicyRule[] = [
  { apiGroups: [''], resources: ['configmaps'], verbs: ['get', 'update'] },
  {
    apiGroups: ['kubevirt.io'],
    resources: ['virtualmachines'],
    verbs: ['create', 'delete', 'get', 'patch'],
  },
  { apiGroups: ['kubevirt.io'], resources: ['virtualmachineinstances'], verbs: ['get'] },
  {
    apiGroups: ['subresources.kubevirt.io'],
    resources: ['virtualmachines/stop'],
    verbs: ['update'],
  },
  {
    apiGroups: ['kubevirt.io'],
    resources: ['virtualmachineinstancemigrations'],
    verbs: ['create'],
  },
  { apiGroups: ['cdi.kubevirt.io'], resources: ['datavolumes'], verbs: ['create', 'delete'] },
  { apiGroups: [''], resources: ['persistentvolumeclaims'], verbs: ['delete'] },
  {
    apiGroups: ['snapshot.kubevirt.io'],
    resources: ['virtualmachinesnapshots', 'virtualmachinerestores'],
    verbs: ['create', 'get', 'delete'],
  },
];

export const storageCheckupRole = (namespace: string): IoK8sApiRbacV1Role => ({
  apiVersion: 'rbac.authorization.k8s.io/v1',
  kind: 'Role',
  metadata: { name: STORAGE_CHECKUP_ROLE, namespace },
  rules: STORAGE_CHECKUP_ROLE_RULES,
});

// Keep in sync with https://github.com/kiagnose/kubevirt-storage-checkup/blob/main/manifests/storage_checkup_cluster_role.yaml
// When the upstream ClusterRole changes, update these rules; existing ClusterRoles are patched on the next install.
export const STORAGE_CHECKUP_CLUSTER_ROLE_RULES: IoK8sApiRbacV1PolicyRule[] = [
  {
    apiGroups: [''],
    resources: ['pods', 'namespaces', 'nodes', 'persistentvolumeclaims', 'persistentvolumes'],
    verbs: ['get', 'list'],
  },
  {
    apiGroups: ['storage.k8s.io'],
    resources: ['storageclasses', 'csidrivers'],
    verbs: ['get', 'list'],
  },
  {
    apiGroups: ['snapshot.storage.k8s.io'],
    resources: ['volumesnapshots', 'volumesnapshotclasses'],
    verbs: ['get', 'list'],
  },
  {
    apiGroups: ['cdi.kubevirt.io'],
    resources: ['storageprofiles', 'dataimportcrons', 'datasources', 'cdis'],
    verbs: ['get', 'list'],
  },
  { apiGroups: ['kubevirt.io'], resources: ['virtualmachineinstances'], verbs: ['get', 'list'] },
  { apiGroups: ['config.openshift.io'], resources: ['clusterversions'], verbs: ['get'] },
];

export const storageCheckupClusterRole = (): IoK8sApiRbacV1ClusterRole => ({
  apiVersion: 'rbac.authorization.k8s.io/v1',
  kind: 'ClusterRole',
  metadata: { name: STORAGE_CHECKUP_CLUSTER_ROLE },
  rules: STORAGE_CHECKUP_CLUSTER_ROLE_RULES,
});

export const storageCheckupRoleBinding = (namespace: string): Record<string, unknown> => ({
  apiVersion: 'rbac.authorization.k8s.io/v1',
  kind: 'RoleBinding',
  metadata: { name: STORAGE_CHECKUP_ROLE, namespace },
  roleRef: { apiGroup: 'rbac.authorization.k8s.io', kind: 'Role', name: STORAGE_CHECKUP_ROLE },
  subjects: [{ kind: 'ServiceAccount', name: STORAGE_CHECKUP_SA, namespace }],
});
