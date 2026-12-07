import { type TFunction } from 'i18next';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  type KubevirtFilter,
  KubevirtFilterLayout,
} from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { getInstanceTypeMemory } from '@kubevirt-utils/resources/instancetype/selectors';
import { getMemory } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { numberOperatorInfo } from '@kubevirt-utils/utils/constants';
import { convertToBaseValue } from '@kubevirt-utils/utils/humanize.js';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';
import {
  getInstanceTypeFromMapper,
  getVMIFromMapper,
  type InstanceTypeMapper,
  type VMIMapper,
} from '@virtualmachines/utils/mappers';

import { getOperatorChipLabel } from './utils';

export const getMemoryFilter = (
  t: TFunction,
  vmiMapper: VMIMapper,
  instanceTypeMapper: InstanceTypeMapper,
): KubevirtFilter<V1VirtualMachine> => ({
  categoryLabel: t('Memory'),
  filterLayout: KubevirtFilterLayout.HIDDEN,
  getChipLabel: getOperatorChipLabel,
  id: VirtualMachineRowFilterType.Memory,
  match: (obj, selected): boolean => {
    const memoryInfo = selected[0];
    if (!memoryInfo) return true;

    const vmi = getVMIFromMapper(vmiMapper, obj);
    const [operator, memoryFilterValue, memoryFilterUnit] = memoryInfo.split(' ');
    const filterBytes = convertToBaseValue(`${memoryFilterValue} ${memoryFilterUnit.slice(0, -1)}`);
    const vmMemory =
      getMemory(obj) ??
      getMemory(vmi) ??
      getInstanceTypeMemory(getInstanceTypeFromMapper(instanceTypeMapper, obj))?.toString();
    const vmBytes = convertToBaseValue(vmMemory);
    return numberOperatorInfo[operator].compareFunction(vmBytes, filterBytes);
  },
});
