import { type ReactNode } from 'react';
import { type TFunction } from 'i18next';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import { getCPU, getMemory } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { getDeletionProtectionPrintableStatus } from '@virtualmachines/details/tabs/configuration/details/components/DeletionProtection/utils/utils';
import { getVirtualMachineStorageClasses } from '@virtualmachines/utils/mappers';

import VMActionsCell from './cells/VMActionsCell';
import VMStorageClassCell from './cells/VMStorageClassCell';
import {
  getCPUUsageDisplayValue,
  getMemoryUsageDisplayValue,
  getNetworkUsageDisplayValue,
} from './usageDisplayValues';
import { getVMMemoryDisplayValue, getVMVCPUDisplayValue } from './usageDisplayValues';
import { VM_COLUMN_KEYS, type VMCallbacks, type VMColumn } from './vmColumnTypes';
import {
  sortByCPUUsage,
  sortByMemoryUsage,
  sortByNetworkUsage,
  sortByStorageClass,
} from './vmSortFunctions';
import { sortByMemory, sortByVCPU } from './vmSortFunctions';

export const getMemoryUsageColumn = (t: TFunction): VMColumn => ({
  additional: true,
  getValue: (row: V1VirtualMachine, callbacks: VMCallbacks): string =>
    getMemoryUsageDisplayValue(row, getMemory(callbacks?.getVmi(row))),
  key: VM_COLUMN_KEYS.memoryUsage,
  label: t('Memory Utilization'),
  sort: sortByMemoryUsage,
  sortable: true,
});

export const getCPUUsageColumn = (t: TFunction): VMColumn => ({
  additional: true,
  getValue: (row: V1VirtualMachine, callbacks: VMCallbacks): string =>
    getCPUUsageDisplayValue(row, getCPU(callbacks?.getVmi(row))),
  key: VM_COLUMN_KEYS.cpuUsage,
  label: t('CPU Utilization'),
  sort: sortByCPUUsage,
  sortable: true,
});

export const getNetworkUsageColumn = (t: TFunction): VMColumn => ({
  additional: true,
  getValue: (row: V1VirtualMachine): string => getNetworkUsageDisplayValue(row),
  key: VM_COLUMN_KEYS.networkUsage,
  label: t('Network'),
  sort: sortByNetworkUsage,
  sortable: true,
});

export const getDeletionProtectionColumn = (t: TFunction): VMColumn => ({
  additional: true,
  getValue: (row: V1VirtualMachine): string => getDeletionProtectionPrintableStatus(row),
  key: VM_COLUMN_KEYS.deletionProtection,
  label: t('Deletion protection'),
  sortable: true,
});

export const getStorageClassColumn = (t: TFunction): VMColumn => ({
  additional: true,
  getValue: (row: V1VirtualMachine, callbacks: VMCallbacks): string => {
    const storageClasses = callbacks?.pvcMapper
      ? getVirtualMachineStorageClasses(row, callbacks.pvcMapper)
      : [];
    return !isEmpty(storageClasses) ? storageClasses.join(', ') : NO_DATA_DASH;
  },
  key: VM_COLUMN_KEYS.storageclassname,
  label: t('Storage class'),
  renderCell: (row: V1VirtualMachine, callbacks: VMCallbacks): ReactNode => (
    <VMStorageClassCell callbacks={callbacks} row={row} />
  ),
  sort: sortByStorageClass,
  sortable: true,
});

export const getActionsColumns = (hideActions: boolean): VMColumn[] =>
  hideActions
    ? []
    : [
        {
          key: VM_COLUMN_KEYS.actions,
          label: '',
          props: { className: 'pf-v6-c-table__action' },
          renderCell: (row: V1VirtualMachine, callbacks: VMCallbacks): ReactNode => (
            <VMActionsCell callbacks={callbacks} row={row} />
          ),
        },
      ];

export const getVCPUColumn = (t: TFunction): VMColumn => ({
  additional: true,
  getValue: (row, callbacks) =>
    getVMVCPUDisplayValue(row, callbacks.getVmi, callbacks.instanceTypeMapper),
  key: VM_COLUMN_KEYS.vcpu,
  label: t('vCPU'),
  sort: sortByVCPU,
  sortable: true,
});
export const getMemoryColumn = (t: TFunction): VMColumn => ({
  additional: true,
  getValue: (row, callbacks) =>
    getVMMemoryDisplayValue(row, callbacks.getVmi, callbacks.instanceTypeMapper),
  key: VM_COLUMN_KEYS.memory,
  label: t('Memory'),
  sort: sortByMemory,
  sortable: true,
});
