import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getVMStatus } from '@kubevirt-utils/resources/shared/vmAndDataSources';
import { OS_NAME_LABELS } from '@kubevirt-utils/resources/template/utils/constants';
import { getOSLabel } from '@kubevirt-utils/resources/vm/utils/operation-system/operationSystem';
import { hasConfiguredPanicDevices } from '@kubevirt-utils/resources/vm/utils/selectors/panicSelectors';
import { VM_STATUS } from '@kubevirt-utils/resources/vm/utils/vmStatus';

/**
 * Count running Windows VMs that do not have panic detection configured on the VM spec.
 * Panic detection is primarily recommended for Windows guests (BSOD reporting).
 */
export const countVMsWithoutPanicDetection = (vms: V1VirtualMachine[]): number =>
  vms.filter(
    (vm) =>
      getVMStatus(vm) === VM_STATUS.Running &&
      getOSLabel(vm) === OS_NAME_LABELS.windows &&
      !hasConfiguredPanicDevices(vm),
  ).length;
