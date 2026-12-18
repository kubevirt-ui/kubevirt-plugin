import DedicatedResourcesModal from '@kubevirt-utils/components/DedicatedResourcesModal/DedicatedResourcesModal';
import EvictionStrategyModal from '@kubevirt-utils/components/EvictionStrategy/EvictionStrategyModal';
import HardwareDevicesHeadlessModeModal from '@kubevirt-utils/components/HardwareDevices/modal/HardwareDevicesHeadlessModeModal';
import HardwareDevicesModal from '@kubevirt-utils/components/HardwareDevices/modal/HardwareDevicesModal';
import { HARDWARE_DEVICE_TYPE } from '@kubevirt-utils/components/HardwareDevices/utils/constants';
import { VirtualMachineDetailsTab } from '@kubevirt-utils/constants/tabs-constants';
import { getGPUDevices, getHostDevices } from '@kubevirt-utils/resources/vm';
import { isEmpty } from '@kubevirt-utils/utils/utils';

import { type PendingChange } from '../../utils/types';
import { getAdditionalHardwarePendingChanges } from './additionalHardwarePendingChanges';
import { type PendingChangeContext } from './types';

export const getHardwarePendingChanges = (context: PendingChangeContext): PendingChange[] => {
  const {
    createModal,
    createProps,
    onSubmit,
    params: {
      dedicatedResourcesChanged,
      effectiveEvictionStrategy,
      evictionStrategyChanged,
      modifiedGPUDevices,
      modifiedHeadlessMode,
      modifiedHostDevices,
      t,
      vm,
      vmi,
    },
  } = context;

  const openEvictionStrategyModal: (() => void) | undefined = effectiveEvictionStrategy
    ? (): void => {
        createModal(({ isOpen, onClose }) => (
          <EvictionStrategyModal
            initialEvictionStrategy={effectiveEvictionStrategy}
            isOpen={isOpen}
            onClose={onClose}
            onSubmit={onSubmit}
            showPendingChangesAlert={!!vmi}
            vm={vm}
          />
        ));
      }
    : undefined;

  return [
    {
      ...createProps(VirtualMachineDetailsTab.Details, () =>
        createModal(({ isOpen, onClose }) => (
          <HardwareDevicesModal
            btnText={t('Add GPU device')}
            headerText={t('GPU devices')}
            initialDevices={getGPUDevices(vm) ?? []}
            isOpen={isOpen}
            onClose={onClose}
            onSubmit={onSubmit}
            type={HARDWARE_DEVICE_TYPE.GPUS}
            vm={vm}
            vmi={vmi}
          />
        )),
      ),
      hasPendingChange: !isEmpty(modifiedGPUDevices),
      label:
        !isEmpty(modifiedGPUDevices) && modifiedGPUDevices?.length > 1
          ? modifiedGPUDevices.join(', ')
          : modifiedGPUDevices[0],
    },
    {
      ...createProps(VirtualMachineDetailsTab.Details, () =>
        createModal(({ isOpen, onClose }) => (
          <HardwareDevicesModal
            btnText={t('Add host device')}
            headerText={t('Host devices')}
            initialDevices={getHostDevices(vm) ?? []}
            isOpen={isOpen}
            onClose={onClose}
            onSubmit={onSubmit}
            type={HARDWARE_DEVICE_TYPE.HOST_DEVICES}
            vm={vm}
            vmi={vmi}
          />
        )),
      ),
      hasPendingChange: !isEmpty(modifiedHostDevices),
      label:
        !isEmpty(modifiedHostDevices) && modifiedHostDevices?.length > 1
          ? modifiedHostDevices.join(', ')
          : modifiedHostDevices[0],
    },
    {
      ...createProps(VirtualMachineDetailsTab.Scheduling, () =>
        createModal(({ isOpen, onClose }) => (
          <DedicatedResourcesModal
            isOpen={isOpen}
            onClose={onClose}
            onSubmit={onSubmit}
            showPendingChangesAlert={!!vmi}
            vm={vm}
          />
        )),
      ),
      hasPendingChange: dedicatedResourcesChanged,
      label: t('Dedicated resources'),
    },
    {
      ...createProps(VirtualMachineDetailsTab.Scheduling, openEvictionStrategyModal),
      hasPendingChange: evictionStrategyChanged,
      label: t('Eviction strategy'),
    },
    {
      ...createProps(VirtualMachineDetailsTab.Details, () =>
        createModal(({ isOpen, onClose }) => (
          <HardwareDevicesHeadlessModeModal
            isOpen={isOpen}
            onClose={onClose}
            onSubmit={onSubmit}
            vm={vm}
            vmi={vmi}
          />
        )),
      ),
      hasPendingChange: modifiedHeadlessMode,
      label: t('Headless mode'),
    },
    ...getAdditionalHardwarePendingChanges(context),
  ];
};
