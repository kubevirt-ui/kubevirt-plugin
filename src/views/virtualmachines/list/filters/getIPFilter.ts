import { type TFunction } from 'i18next';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  type KubevirtFilter,
  KubevirtFilterLayout,
} from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { getVMIIPAddresses } from '@kubevirt-utils/resources/vmi/utils/ips';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';
import { getVMIFromMapper, type VMIMapper } from '@virtualmachines/utils/mappers';
import { compareCIDR } from '@virtualmachines/utils/utils';

export const getIPFilter = (
  t: TFunction,
  vmiMapper: VMIMapper,
): KubevirtFilter<V1VirtualMachine> => ({
  categoryLabel: t('IP Address'),
  filterLayout: KubevirtFilterLayout.HIDDEN,
  id: VirtualMachineRowFilterType.IP,
  match: (obj, selected): boolean => {
    if (isEmpty(selected)) return true;

    const vmi = getVMIFromMapper(vmiMapper, obj);
    const ipAddresses = getVMIIPAddresses(vmi);
    return selected.some((search) =>
      search.includes('/')
        ? ipAddresses.some((ipAddress) => compareCIDR(search, ipAddress))
        : ipAddresses.some((ipAddress) => ipAddress?.includes(search)),
    );
  },
});
