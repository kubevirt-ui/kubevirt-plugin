import {
  type V1VirtualMachine,
  type V1VirtualMachineInstanceMigration,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { TELEMETRY_VM_ACTION } from '@kubevirt-utils/extensions/telemetry/utils/property-constants';
import { logVMBulkActionPerformed } from '@kubevirt-utils/extensions/telemetry/vm-actions';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { getVMNamesByNamespace } from '@virtualmachines/actions/components/ConfirmMultipleVMActionsModal/utils/utils';

export type BulkMigrateOutcome = {
  failedToStartCount: number;
  failedToStartVmsByNamespace: Record<string, string[]>;
};

export const runBulkMigrateWithOutcome = async (
  vms: V1VirtualMachine[],
  migrate: (vm: V1VirtualMachine) => Promise<V1VirtualMachineInstanceMigration>,
): Promise<BulkMigrateOutcome> => {
  const results = await Promise.allSettled(vms?.map((vm) => migrate(vm)) ?? []);

  if (vms.length) {
    logVMBulkActionPerformed(TELEMETRY_VM_ACTION.MIGRATE, vms.length);
  }

  const failedToStartVms: V1VirtualMachine[] = [];

  for (const [index, result] of results.entries()) {
    if (result.status === 'rejected') {
      kubevirtConsole.error('Failed to migrate:', result.reason);
      const vm = vms[index];
      if (vm) {
        failedToStartVms.push(vm);
      }
    }
  }

  return {
    failedToStartCount: failedToStartVms.length,
    failedToStartVmsByNamespace: getVMNamesByNamespace(failedToStartVms),
  };
};
