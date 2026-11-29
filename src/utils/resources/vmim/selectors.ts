import {
  type V1VirtualMachineInstance,
  type V1VirtualMachineInstanceMigration,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getStatusConditions } from '@kubevirt-utils/resources/shared/conditions';

export const getMigrationPod = (vmim: V1VirtualMachineInstanceMigration): string | undefined =>
  vmim?.status?.migrationState?.sourcePod;

export const getMigrationSourceNode = (
  vmim: V1VirtualMachineInstanceMigration,
): string | undefined => vmim?.status?.migrationState?.sourceNode;

export const getMigrationTargetNode = (
  vmim: V1VirtualMachineInstanceMigration,
): string | undefined => vmim?.status?.migrationState?.targetNode;

export const getMigrationPhase = (vmim: V1VirtualMachineInstanceMigration): string | undefined =>
  vmim?.status?.phase;

const trimFailureText = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  return trimmed === '' ? undefined : trimmed;
};

const vmiMatchesVmim = (
  vmim: V1VirtualMachineInstanceMigration,
  vmi?: V1VirtualMachineInstance,
): boolean => {
  const vmimUid = vmim?.metadata?.uid;
  const vmiMigrationUid = vmi?.status?.migrationState?.migrationUid;
  return !vmimUid || !vmiMigrationUid || vmiMigrationUid === vmimUid;
};

/** VMIM migrationState is authoritative for a table row; VMI applies only when it references this VMIM. */
export const getMigrationFailureReason = (
  vmim: V1VirtualMachineInstanceMigration,
  vmi?: V1VirtualMachineInstance,
): string | undefined => {
  const vmimFailureReason = trimFailureText(vmim?.status?.migrationState?.failureReason);
  if (vmimFailureReason) {
    return vmimFailureReason;
  }

  const vmiFailureReason = trimFailureText(vmi?.status?.migrationState?.failureReason);

  if (vmiFailureReason && vmiMatchesVmim(vmim, vmi)) {
    return vmiFailureReason;
  }

  const conditionWithDetail = [...getStatusConditions(vmim)].reverse().find((condition) => {
    return trimFailureText(condition?.message) ?? trimFailureText(condition?.reason);
  });

  return (
    trimFailureText(conditionWithDetail?.message) ?? trimFailureText(conditionWithDetail?.reason)
  );
};
