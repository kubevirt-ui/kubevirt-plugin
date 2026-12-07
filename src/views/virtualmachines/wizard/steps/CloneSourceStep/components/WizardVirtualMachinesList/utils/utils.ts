import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type ColumnConfig } from '@kubevirt-utils/hooks/useDataViewTableSort/types';
import { type PaginationState } from '@kubevirt-utils/hooks/usePagination/utils/types';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { truncateToK8sName } from '@kubevirt-utils/utils/nameGenerators';
import { isVM } from '@kubevirt-utils/utils/typeGuards';
import { getCluster } from '@multicluster/helpers/selectors';
import { type TableColumn } from '@openshift-console/dynamic-plugin-sdk';
import type { VMCallbacks } from '@virtualmachines/list/vmColumnTypes';
import {
  getVMIFromMapper,
  getVMIMFromMapper,
  type InstanceTypeMapper,
  type PVCMapper,
  type VMIMapper,
  type VMIMMapper,
} from '@virtualmachines/utils/mappers';

const getActiveColumnsManagedKeys = <TCallbacks>(
  activeColumns: TableColumn<V1VirtualMachine>[] | undefined,
  manageableColumns: ColumnConfig<V1VirtualMachine, TCallbacks>[],
): (string | undefined)[] => {
  if (isEmpty(activeColumns)) {
    return manageableColumns.filter((col) => !col.additional).map((col) => col.key);
  }

  return activeColumns?.map((col) => col?.id);
};

export const getActiveColumnKeys = <TCallbacks>(
  activeColumns: TableColumn<V1VirtualMachine>[] | undefined,
  columnsWithoutSelection: ColumnConfig<V1VirtualMachine, TCallbacks>[],
  manageableColumns: ColumnConfig<V1VirtualMachine, TCallbacks>[],
): string[] => {
  const managedKeys = getActiveColumnsManagedKeys(activeColumns, manageableColumns);

  const nonManageableKeys = columnsWithoutSelection.reduce<string[]>((acc, column) => {
    if (!column.label) {
      acc.push(column.key);
    }
    return acc;
  }, []);

  return Array.from(new Set([...nonManageableKeys, ...managedKeys]));
};

export const getPaginatedVMs = (
  filteredVMs: undefined | V1VirtualMachine[],
  pagination: PaginationState,
): V1VirtualMachine[] => {
  const { endIndex, startIndex } = pagination;
  return filteredVMs?.slice(startIndex, endIndex) ?? [];
};

export const getVMTableCallbacks = (
  vmiMapper: VMIMapper,
  vmimMapper: VMIMMapper,
  pvcMapper: PVCMapper,
  instanceTypeMapper: InstanceTypeMapper,
): VMCallbacks => ({
  getVmi: (vm: V1VirtualMachine) => getVMIFromMapper(vmiMapper, vm),
  getVmim: (vm: V1VirtualMachine) =>
    getVMIMFromMapper(vmimMapper, getName(vm), getNamespace(vm), getCluster(vm)),
  instanceTypeMapper,
  pvcMapper,
  vmiMapper,
  vmimMapper,
});

export const getCloneSourceVMName = (vm: V1VirtualMachine): string => {
  const sourceVMName = getName(vm);
  return truncateToK8sName(isVM(vm) ? `${sourceVMName}-clone` : sourceVMName);
};

export const getPaginationFirstPageState = (prevPagination: PaginationState): PaginationState => ({
  ...prevPagination,
  endIndex: prevPagination.perPage,
  page: 1,
  startIndex: 0,
});

type VMConfiguration = {
  isRowSelected: boolean;
  rowId: string;
};

export const getVMConfiguration = (
  currentVM: V1VirtualMachine,
  selectedVM: V1VirtualMachine | null,
): VMConfiguration => {
  const currentVMName = getName(currentVM);
  const currentVMNamespace = getNamespace(currentVM);
  const currentVMCluster = getCluster(currentVM);

  const selectedVMName = getName(selectedVM);
  const selectedVMNamespace = getNamespace(selectedVM);
  const selectedVMCluster = getCluster(selectedVM);

  const isRowSelected =
    currentVMName === selectedVMName &&
    currentVMNamespace === selectedVMNamespace &&
    currentVMCluster === selectedVMCluster;

  return {
    isRowSelected,
    rowId: `${currentVMCluster}-${currentVMNamespace}-${currentVMName}`,
  };
};
