import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import type { VMActionTelemetry } from '@kubevirt-utils/extensions/telemetry/utils/types';
import { logVMBulkActionPerformed } from '@kubevirt-utils/extensions/telemetry/vm-actions';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { getCluster } from '@multicluster/helpers/selectors';

export const getVMNamesByNamespace = (vms: V1VirtualMachine[]): { [key: string]: string[] } =>
  vms?.reduce((acc: { [key: string]: string[] }, vm) => {
    const vmName = getName(vm);
    const vmNamespace = getNamespace(vm);
    if (!vmName || !vmNamespace) return acc;
    const existingNames = acc[vmNamespace] ?? [];
    acc[vmNamespace] = [vmName, ...existingNames];
    return acc;
  }, {});

export const getNamespaces = (vms: V1VirtualMachine[]): string[] => [
  ...new Set(vms.map((vm) => getNamespace(vm))),
];

export const getClusters = (vms: V1VirtualMachine[]): string[] =>
  [...new Set(vms.map((vm) => getCluster(vm)))].filter((cluster) => cluster !== undefined);

export type BulkVMActionSummary = {
  failedCount: number;
  totalCount: number;
};

export const runActionOnVMsWithSummary = async (
  vms: V1VirtualMachine[],
  action: (vm: V1VirtualMachine) => Promise<string | void>,
  telemetryAction: VMActionTelemetry | undefined,
  actionTypeLabel: string,
): Promise<BulkVMActionSummary> => {
  const results: PromiseSettledResult<string | void>[] = await Promise.allSettled(
    vms?.map((vm) => action(vm)) ?? [],
  );

  if (vms.length && telemetryAction) {
    logVMBulkActionPerformed(telemetryAction, vms.length);
  }

  const actionLabel = actionTypeLabel.toLowerCase();
  const failures: PromiseRejectedResult[] = results.filter(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  );

  for (const failure of failures) {
    kubevirtConsole.error(`Failed to ${actionLabel}:`, failure.reason);
  }

  return { failedCount: failures.length, totalCount: vms?.length ?? 0 };
};

export const runActionOnVMs = async (
  vms: V1VirtualMachine[],
  action: (vm: V1VirtualMachine) => Promise<string | void>,
  telemetryAction: VMActionTelemetry | undefined,
  actionTypeLabel: string,
): Promise<void> => {
  if (!telemetryAction) {
    kubevirtConsole.error(`Unsupported bulk action for telemetry: ${actionTypeLabel}`);
  }

  const { failedCount, totalCount } = await runActionOnVMsWithSummary(
    vms,
    action,
    telemetryAction,
    actionTypeLabel,
  );

  if (failedCount === 0) {
    return;
  }

  throw new Error(
    `Failed to ${actionTypeLabel.toLowerCase()} for ${failedCount} of ${totalCount} VirtualMachine(s)`,
  );
};
