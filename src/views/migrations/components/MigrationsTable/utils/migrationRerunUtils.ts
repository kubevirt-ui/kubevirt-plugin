import { VirtualMachineModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getMigrationPhase } from '@kubevirt-utils/resources/vmim/selectors';
import { vmimStatuses } from '@kubevirt-utils/resources/vmim/statuses';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { getCluster } from '@multicluster/helpers/selectors';
import {
  cancelFailedMigrationIfPresent,
  migrateVM,
} from '@virtualmachines/actions/computeMigrationActions';

import { type MigrationTableDataLayout } from './utils';

export const isFailedMigrationRow = (row: MigrationTableDataLayout): boolean =>
  getMigrationPhase(row.vmim) === vmimStatuses.Failed;

export const getFailedSelectedMigrations = (
  selectedMigrations: MigrationTableDataLayout[],
): MigrationTableDataLayout[] => selectedMigrations.filter(isFailedMigrationRow);

export const getVirtualMachineFromMigrationRow = (
  row: MigrationTableDataLayout,
): V1VirtualMachine | undefined => {
  const { vmim, vmiObj } = row;
  const name = getName(vmiObj) ?? vmim?.spec?.vmiName;
  const namespace = getNamespace(vmiObj) ?? getNamespace(vmim);
  const cluster = getCluster(vmiObj) ?? getCluster(vmim);

  if (!name || !namespace) {
    return undefined;
  }

  return {
    apiVersion: `${VirtualMachineModel.apiGroup}/${VirtualMachineModel.apiVersion}`,
    cluster,
    kind: VirtualMachineModel.kind,
    metadata: { name, namespace },
  } as V1VirtualMachine;
};

export const getMigrationRerunRowKey = (row: MigrationTableDataLayout): string | undefined => {
  const vm = getVirtualMachineFromMigrationRow(row);
  if (!vm) {
    return undefined;
  }
  return `${getCluster(vm) ?? ''}/${getNamespace(vm)}/${getName(vm)}`;
};

export const getVirtualMachinesForRerun = (
  failedRows: MigrationTableDataLayout[],
): V1VirtualMachine[] => {
  const seen = new Set<string>();
  return failedRows.reduce<V1VirtualMachine[]>((vms, row) => {
    const key = getMigrationRerunRowKey(row);
    const vm = getVirtualMachineFromMigrationRow(row);
    if (!key || !vm || seen.has(key)) {
      return vms;
    }
    seen.add(key);
    return [...vms, vm];
  }, []);
};

const groupFailedRowsByVm = (
  failedRows: MigrationTableDataLayout[],
): Map<string, MigrationTableDataLayout[]> =>
  failedRows.reduce<Map<string, MigrationTableDataLayout[]>>((groups, row) => {
    const key = getMigrationRerunRowKey(row);
    if (!key || !row.vmim) {
      return groups;
    }
    const existing = groups.get(key) ?? [];
    groups.set(key, [...existing, row]);
    return groups;
  }, new Map());

/** Deletes selected failed VMIMs for each VM, then starts a new automatic live migration. */
export const rerunFailedMigrations = async (
  failedRows: MigrationTableDataLayout[],
): Promise<void> => {
  const rowsByVm = groupFailedRowsByVm(failedRows);
  const results = await Promise.allSettled(
    [...rowsByVm.values()].map(async (rows) => {
      const vm = getVirtualMachineFromMigrationRow(rows[0]);
      if (!vm) {
        kubevirtConsole.error('Missing VirtualMachine data for re-run migration, skipping');
        return;
      }
      await Promise.all(rows.map((row) => cancelFailedMigrationIfPresent(row.vmim)));
      await migrateVM(vm);
    }),
  );

  const failures = results.filter(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  );

  if (failures.length === 0) {
    return;
  }

  throw new Error(
    `Failed to re-run migration for ${failures.length} of ${rowsByVm.size} VirtualMachine(s)`,
  );
};
