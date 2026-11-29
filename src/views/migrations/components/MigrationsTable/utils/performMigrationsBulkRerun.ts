import { TELEMETRY_VM_ACTION } from '@kubevirt-utils/extensions/telemetry/utils/property-constants';
import { logVMBulkActionPerformed } from '@kubevirt-utils/extensions/telemetry/vm-actions';

import {
  getFailedSelectedMigrations,
  getVirtualMachinesForRerun,
  rerunFailedMigrations,
} from './migrationRerunUtils';
import { type MigrationTableDataLayout } from './utils';

export const performMigrationsBulkRerun = async (
  selectedMigrations: MigrationTableDataLayout[],
): Promise<void> => {
  const failedRows = getFailedSelectedMigrations(selectedMigrations);
  const vmsToRerun = getVirtualMachinesForRerun(failedRows);

  await rerunFailedMigrations(failedRows);

  if (failedRows.length > 0) {
    logVMBulkActionPerformed(TELEMETRY_VM_ACTION.MIGRATE, vmsToRerun.length);
  }
};
