import { VirtualMachineInstanceMigrationModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  type V1VirtualMachine,
  type V1VirtualMachineInstanceMigration,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { isForbiddenError, isK8sNotFoundError } from '@kubevirt-utils/resources/errorStatusChecks';
import { getRandomChars, truncateToK8sName } from '@kubevirt-utils/utils/nameGenerators';
import { getCluster } from '@multicluster/helpers/selectors';
import { kubevirtK8sCreate, kubevirtK8sDelete } from '@multicluster/k8sRequests';

export const migrateVM = async (
  vm: V1VirtualMachine,
  node?: string,
): Promise<V1VirtualMachineInstanceMigration> => {
  const name = vm?.metadata?.name;
  const namespace = vm?.metadata?.namespace;

  const migrationData: V1VirtualMachineInstanceMigration = {
    apiVersion: 'kubevirt.io/v1',
    kind: 'VirtualMachineInstanceMigration',
    metadata: {
      name: truncateToK8sName(name, `mig-${getRandomChars(4)}`),
    },
    spec: {
      vmiName: name,
    },
  };

  if (node) {
    migrationData.spec.addedNodeSelector = { 'kubernetes.io/hostname': node };
  }

  return kubevirtK8sCreate({
    cluster: getCluster(vm),
    data: migrationData,
    model: VirtualMachineInstanceMigrationModel,
    ns: namespace,
  });
};

export const cancelMigration = async (vmim: V1VirtualMachineInstanceMigration): Promise<void> => {
  await kubevirtK8sDelete({
    cluster: vmim?.cluster,
    model: VirtualMachineInstanceMigrationModel,
    resource: vmim,
  });
};

/** Delete a failed VMIM when possible; missing or forbidden delete does not block a new migration. */
export const cancelFailedMigrationIfPresent = async (
  vmim: V1VirtualMachineInstanceMigration,
): Promise<void> => {
  try {
    await cancelMigration(vmim);
  } catch (error) {
    if (isK8sNotFoundError(error) || isForbiddenError(error)) {
      return;
    }
    throw error;
  }
};
