import {
  MigrationPolicyModelRef,
  VirtualMachineClusterInstancetypeModelRef,
  VirtualMachineInstancetypeModelRef,
  VirtualMachineModelRef,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import type { K8sModel } from '@openshift-console/dynamic-plugin-sdk';

// relative imports: this module is loaded by the rspack config, which does not resolve tsconfig paths
import { COMPUTE_MIGRATIONS_PAGE_PATH } from '../views/migrations/constants';
import { VM_TEMPLATES_PATH_SEGMENT } from '../views/templates/constants';

export const BASE_K8S_API_PATH = '/api/kubernetes';

/** Proxy path prefix used by the multicluster SDK to reach spoke-cluster K8s APIs. */
export const FLEET_SPOKE_PROXY_BASE_PATH =
  '/api/proxy/plugin/mce/console/multicloud/managedclusterproxy';

export const FLEET_BASE_PATH = '/fleet-virtualization';

export const FLEET_VIRTUAL_MACHINES_PATH = `${FLEET_BASE_PATH}/${VirtualMachineModelRef}`;
export const FLEET_TEMPLATES_PATH = `${FLEET_BASE_PATH}/${VM_TEMPLATES_PATH_SEGMENT}`;
export const FLEET_BOOTABLE_VOLUMES_PATH = `${FLEET_BASE_PATH}/bootablevolumes`;
export const FLEET_INSTANCETYPES_PATH = `${FLEET_BASE_PATH}/${VirtualMachineClusterInstancetypeModelRef}`;
export const FLEET_NS_INSTANCETYPES_PATH = `${FLEET_BASE_PATH}/${VirtualMachineInstancetypeModelRef}`;
export const FLEET_MIGRATION_POLICIES_PATH = `${FLEET_BASE_PATH}/${MigrationPolicyModelRef}`;
export const FLEET_COMPUTE_MIGRATIONS_PATH = `${FLEET_BASE_PATH}/${COMPUTE_MIGRATIONS_PAGE_PATH}`;
export const FLEET_CHECKUPS_PATH = `${FLEET_BASE_PATH}/checkups`;
export const FLEET_SETTINGS_PATH = `${FLEET_BASE_PATH}/virtualization-settings`;
export const FLEET_WIZARD_PATH = `${FLEET_BASE_PATH}/vm-wizard`;

export const FLAG_KUBEVIRT_DYNAMIC_ACM = 'KUBEVIRT_DYNAMIC_ACM';
export const FLAG_DISALLOWED_KUBEVIRT_DYNAMIC_ACM = 'DISALLOWED_KUBEVIRT_DYNAMIC_ACM';

export const CROSS_CLUSTER_MIGRATION_ACTION_ID = 'cross-cluster-migration';

export const CONSOLE_URL_CLAIM = 'consoleurl.cluster.open-cluster-management.io';

export const ManagedClusterModel: K8sModel = {
  abbr: 'MC',
  apiGroup: 'cluster.open-cluster-management.io',
  apiVersion: 'v1',
  crd: true,
  kind: 'ManagedCluster',
  label: 'ManagedCluster',
  labelPlural: 'ManagedClusters',
  namespaced: false,
  plural: 'managedclusters',
};
