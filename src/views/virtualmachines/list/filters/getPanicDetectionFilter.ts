import type { TFunction } from 'i18next';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  type KubevirtFilter,
  KubevirtFilterLayout,
} from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { getVMStatus } from '@kubevirt-utils/resources/shared/vmAndDataSources';
import { OS_NAME_LABELS } from '@kubevirt-utils/resources/template/utils/constants';
import { getOSLabel } from '@kubevirt-utils/resources/vm/utils/operation-system/operationSystem';
import { hasConfiguredPanicDevices } from '@kubevirt-utils/resources/vm/utils/selectors/panicSelectors';
import { VM_STATUS } from '@kubevirt-utils/resources/vm/utils/vmStatus';
import { PanicDetectionStatus } from '@search/utils/constants';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';

const matchesPanicDetectionStatus = (vm: V1VirtualMachine, status: string): boolean => {
  const isRunning = getVMStatus(vm) === VM_STATUS.Running;
  if (!isRunning || getOSLabel(vm) !== OS_NAME_LABELS.windows) {
    return false;
  }

  const hasPanicDetection = hasConfiguredPanicDevices(vm);
  switch (status) {
    case PanicDetectionStatus.NOT_CONFIGURED:
      return !hasPanicDetection;
    case PanicDetectionStatus.CONFIGURED:
      return hasPanicDetection;
    default:
      return false;
  }
};

export const getPanicDetectionFilter = (t: TFunction): KubevirtFilter<V1VirtualMachine> => ({
  categoryLabel: t('Panic detection'),
  filterLayout: KubevirtFilterLayout.SELECT,
  id: VirtualMachineRowFilterType.PanicDetection,
  match: (obj, selected) => selected.some((status) => matchesPanicDetectionStatus(obj, status)),
  options: [
    { label: t('Not configured'), value: PanicDetectionStatus.NOT_CONFIGURED },
    { label: t('Configured'), value: PanicDetectionStatus.CONFIGURED },
  ],
});
