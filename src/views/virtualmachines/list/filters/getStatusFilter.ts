import { type TFunction } from 'i18next';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  type KubevirtFilter,
  KubevirtFilterLayout,
} from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { getVMStatus } from '@kubevirt-utils/resources/shared/vmAndDataSources';
import { ERROR_STATUS } from '@kubevirt-utils/resources/vm/utils/vmStatus';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';
import {
  isErrorPrintableStatus,
  printableVMStatus,
  STATUS_VALUE_GROUPS,
} from '@virtualmachines/utils/virtualMachineStatuses';

export const getStatusFilter = (t: TFunction): KubevirtFilter<V1VirtualMachine> => ({
  categoryLabel: t('Status'),
  filterLayout: KubevirtFilterLayout.SELECT,
  id: VirtualMachineRowFilterType.Status,
  match: (obj, selected): boolean => {
    const status = getVMStatus(obj);
    const isError = selected.includes(ERROR_STATUS) && isErrorPrintableStatus(status);
    return selected.includes(status) || isError;
  },
  optionGroups: [
    { values: STATUS_VALUE_GROUPS[0] },
    { label: t('Starting up'), values: STATUS_VALUE_GROUPS[1] },
    { label: t('Shutting down'), values: STATUS_VALUE_GROUPS[2] },
  ],
  options: [
    ...Object.keys(printableVMStatus).map((status) => ({
      label: status,
      value: status,
    })),
    { label: t('Error'), value: ERROR_STATUS },
  ],
  showAllBadge: true,
});
