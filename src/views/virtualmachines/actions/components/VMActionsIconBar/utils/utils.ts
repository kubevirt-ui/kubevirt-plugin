import type { TFunction } from 'i18next';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import type { ModalComponent } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { EjectIcon, PauseIcon, PlayIcon, RedoIcon, SquareIcon } from '@patternfly/react-icons';
import type { VMActionIconDetails } from '@virtualmachines/actions/components/VMActionsIconBar/utils/types';
import { createVirtualMachineActionFactory } from '@virtualmachines/actions/VirtualMachineActionFactory';
import {
  isPaused,
  isRestoring,
  isSnapshotting,
} from '@virtualmachines/utils/virtualMachineStatuses';

export const getVMActionIconsDetails = (
  vm: V1VirtualMachine,
  confirmVMActions: boolean,
  createModal: (modal: ModalComponent) => void,
  t: TFunction,
): VMActionIconDetails[] => {
  if (isSnapshotting(vm) || isRestoring(vm)) return [];

  const VirtualMachineActionFactory = createVirtualMachineActionFactory(t);

  const startAction = VirtualMachineActionFactory.start(vm);
  const stopAction = VirtualMachineActionFactory.stop(vm, createModal, confirmVMActions);
  const restartAction = VirtualMachineActionFactory.restart(vm, createModal, confirmVMActions);
  const pauseAction = VirtualMachineActionFactory.pause(vm, createModal, confirmVMActions);

  return [
    {
      action: stopAction,
      icon: SquareIcon,
      isDisabled: stopAction?.disabled,
    },
    {
      action: restartAction,
      icon: RedoIcon,
      isDisabled: restartAction?.disabled,
    },
    {
      action: pauseAction,
      icon: PauseIcon,
      isDisabled: pauseAction?.disabled,
      isHidden: isPaused(vm),
    },
    {
      action: VirtualMachineActionFactory.unpause(vm),
      icon: EjectIcon,
      iconClassname: 'vm-actions-icon-bar__icon--unpause',
      isHidden: !isPaused(vm),
    },
    {
      action: startAction,
      icon: PlayIcon,
      isDisabled: startAction?.disabled,
    },
  ];
};
