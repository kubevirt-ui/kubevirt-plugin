import { type KubevirtFilterState } from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';

export enum HWDeviceKind {
  GPU = 'gpu',
  HOST = 'host',
}

export enum SchedulingKind {
  AFFINITY_RULES = 'affinityRules',
  NODE_SELECTOR = 'nodeSelector',
}

export enum GuestAgentStatus {
  NOT_REPORTING = 'notReporting',
  REPORTING = 'reporting',
}

export enum PanicDetectionStatus {
  CONFIGURED = 'configured',
  NOT_CONFIGURED = 'notConfigured',
}

export const singleStringFields = new Set([
  VirtualMachineRowFilterType.DateCreatedFrom,
  VirtualMachineRowFilterType.DateCreatedTo,
  VirtualMachineRowFilterType.Description,
  VirtualMachineRowFilterType.IP,
  VirtualMachineRowFilterType.Name,
]);

export const arrayFields = new Set([
  VirtualMachineRowFilterType.Architecture,
  VirtualMachineRowFilterType.Cluster,
  VirtualMachineRowFilterType.Group,
  VirtualMachineRowFilterType.Labels,
  VirtualMachineRowFilterType.NAD,
  VirtualMachineRowFilterType.Node,
  VirtualMachineRowFilterType.OS,
  VirtualMachineRowFilterType.Project,
  VirtualMachineRowFilterType.Status,
  VirtualMachineRowFilterType.StorageClass,
]);

export const skipRowFilterPrefix = new Set([
  VirtualMachineRowFilterType.Name,
  VirtualMachineRowFilterType.Labels,
  VirtualMachineRowFilterType.IP,
]);

export const validSearchQueryParams: string[] = Object.values(VirtualMachineRowFilterType);

export const emptyFilterState = validSearchQueryParams.reduce<Partial<KubevirtFilterState>>(
  (acc, key) => {
    acc[key] = [];
    return acc;
  },
  {},
);

export const VM_SEARCH_INPUT_ID = 'vm-search-input';
