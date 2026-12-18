import { type TFunction } from 'i18next';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  type KubevirtFilter,
  KubevirtFilterLayout,
} from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getNetworks } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';

export const getNADsFilter = (t: TFunction): KubevirtFilter<V1VirtualMachine> => ({
  categoryLabel: t('NADs'),
  filterLayout: KubevirtFilterLayout.HIDDEN,
  id: VirtualMachineRowFilterType.NAD,
  match: (obj, selected): boolean => {
    const networkNames = getNetworks(obj)
      ?.map((network) => network.multus?.networkName)
      .filter(Boolean)
      .map((networkName) =>
        networkName?.includes('/') ? networkName : `${getNamespace(obj)}/${networkName}`,
      );
    return networkNames?.some((networkName) => selected.includes(networkName));
  },
});
