import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { reconcileVMDraftValue } from '@virtualmachines/wizard/utils/reconcileVMDraftValue';

// Both the customized draft and the newly generated VM changed a value: the generated value wins.
export const reconcileVMDraftUpdate = (
  originalVM: V1VirtualMachine,
  currentVM: V1VirtualMachine,
  updatedVM: V1VirtualMachine,
): V1VirtualMachine => reconcileVMDraftValue(originalVM, currentVM, updatedVM);
