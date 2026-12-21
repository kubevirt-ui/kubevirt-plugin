import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';

import { reconcileVMDraftValue } from './reconcileVMDraftValue';

export const reconcileVMDraftUpdate = (
  originalVM: V1VirtualMachine,
  currentVM: V1VirtualMachine,
  updatedVM: V1VirtualMachine,
): V1VirtualMachine => reconcileVMDraftValue(originalVM, currentVM, updatedVM);
