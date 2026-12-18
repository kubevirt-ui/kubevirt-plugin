import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getInstanceTypeCPU,
  getInstanceTypeMemory,
} from '@kubevirt-utils/resources/instancetype/selectors';
import { getDescription } from '@kubevirt-utils/resources/shared/metadata';
import { vCPUCount } from '@kubevirt-utils/resources/template/utils/flavor';
import { getCPU, getMemory } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { getVMINodeName } from '@kubevirt-utils/resources/vmi/utils/selectors';
import { convertToBaseValue } from '@kubevirt-utils/utils/humanize.js';
import { SortByDirection } from '@patternfly/react-table';
import { getVirtualMachineStorageClasses } from '@virtualmachines/utils/mappers';
import { getInstanceTypeFromMapper } from '@virtualmachines/utils/mappers';

import {
  getCPUUsagePercentage,
  getMemoryUsagePercentage,
  getNetworkUsagePercentage,
} from './metrics';
import { type VMCallbacks } from './vmColumnTypes';

const EMPTY_STRING_VALUE = '';
const EMPTY_NUMBER_VALUE = 0;

const createVMSort = (
  compareFn: (a: V1VirtualMachine, b: V1VirtualMachine, callbacks?: VMCallbacks) => number,
) => {
  return (
    data: V1VirtualMachine[],
    direction: SortByDirection,
    callbacks?: VMCallbacks,
  ): V1VirtualMachine[] => {
    return [...data].sort((a, b) => {
      const result = compareFn(a, b, callbacks);
      return direction === SortByDirection.asc ? result : -result;
    });
  };
};

const createNullSafeSort = (
  extractor: (vm: V1VirtualMachine, callbacks?: VMCallbacks) => number | string | undefined,
  isString = false,
): ((
  data: V1VirtualMachine[],
  direction: SortByDirection,
  callbacks?: VMCallbacks,
) => V1VirtualMachine[]) => {
  return createVMSort((a, b, callbacks) => {
    const firstValue = extractor(a, callbacks);
    const secondValue = extractor(b, callbacks);

    return isString
      ? ((firstValue as string) ?? EMPTY_STRING_VALUE).localeCompare(
          (secondValue as string) ?? EMPTY_STRING_VALUE,
        )
      : ((firstValue as number) ?? EMPTY_NUMBER_VALUE) -
          ((secondValue as number) ?? EMPTY_NUMBER_VALUE);
  });
};

export const sortByNode = createNullSafeSort(
  (vm, callbacks) => getVMINodeName(callbacks?.getVmi(vm)),
  true,
);

export const sortByDescription = createNullSafeSort((vm) => getDescription(vm), true);

export const sortByMemoryUsage = createNullSafeSort((vm, callbacks) =>
  getMemoryUsagePercentage(vm, getMemory(callbacks?.getVmi(vm))),
);

export const sortByCPUUsage = createNullSafeSort((vm, callbacks) =>
  getCPUUsagePercentage(vm, getCPU(callbacks?.getVmi(vm))),
);

export const sortByNetworkUsage = createNullSafeSort((vm) => getNetworkUsagePercentage(vm));

export const sortByStorageClass = createNullSafeSort(
  (vm, callbacks) =>
    callbacks?.pvcMapper ? getVirtualMachineStorageClasses(vm, callbacks.pvcMapper)[0] : undefined,
  true,
);
export const sortByMemory = createNullSafeSort((vm, callbacks) => {
  const vmi = callbacks?.getVmi(vm);
  const memory =
    getMemory(vm) ??
    getMemory(vmi) ??
    getInstanceTypeMemory(getInstanceTypeFromMapper(callbacks?.instanceTypeMapper, vm))?.toString();
  return memory ? convertToBaseValue(memory) : undefined;
});
export const sortByVCPU = createNullSafeSort((vm, callbacks) => {
  const vmi = callbacks?.getVmi(vm);
  const cpuSpec = getCPU(vm) ?? getCPU(vmi);
  if (cpuSpec) return vCPUCount(cpuSpec);
  return getInstanceTypeCPU(getInstanceTypeFromMapper(callbacks?.instanceTypeMapper, vm));
});
