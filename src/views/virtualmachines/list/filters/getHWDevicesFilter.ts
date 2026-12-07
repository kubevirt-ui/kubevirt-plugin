import type { TFunction } from 'i18next';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import type { KubevirtFilter } from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { KubevirtFilterLayout } from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import {
  getGPUDevices,
  getHostDevices,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { HWDeviceKind } from '@search/utils/constants';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';

export const getHWDevicesFilter = (t: TFunction): KubevirtFilter<V1VirtualMachine> => ({
  categoryLabel: t('Hardware devices'),
  categoryLabelShort: t('HW devices'),
  filterLayout: KubevirtFilterLayout.SELECT,
  id: VirtualMachineRowFilterType.HWDevices,
  match: (obj, selected) =>
    (selected.includes(HWDeviceKind.GPU) && !isEmpty(getGPUDevices(obj))) ||
    (selected.includes(HWDeviceKind.HOST) && !isEmpty(getHostDevices(obj))),
  options: [
    { label: t('GPU devices'), value: HWDeviceKind.GPU },
    { label: t('Host devices'), value: HWDeviceKind.HOST },
  ],
});
