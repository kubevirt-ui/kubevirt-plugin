import StartPauseModal from '@kubevirt-utils/components/StartPauseModal/StartPauseModal';
import { VirtualMachineDetailsTab } from '@kubevirt-utils/constants/tabs-constants';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';

import { type PendingChange } from '../../utils/types';
import { type PendingChangeContext } from './types';

export const getAdditionalHardwarePendingChanges = ({
  createModal,
  createProps,
  onSubmit,
  params: {
    modifiedGuestSystemAccessLog,
    modifiedVolumesHotplug,
    modifiedVSOCK,
    startStrategyChanged,
    t,
    vm,
    vmi,
  },
}: PendingChangeContext): PendingChange[] => [
  {
    ...createProps(VirtualMachineDetailsTab.Details, () =>
      createModal(({ isOpen, onClose }) => (
        <StartPauseModal
          headerText={t('Start in pause mode')}
          isOpen={isOpen}
          onClose={onClose}
          onSubmit={onSubmit}
          vm={vm}
          vmi={vmi}
        />
      )),
    ),
    hasPendingChange: startStrategyChanged,
    label: t('Start in pause mode'),
  },
  {
    ...createProps(VirtualMachineDetailsTab.Storage),
    hasPendingChange: !isEmpty(modifiedVolumesHotplug),
    label: `${t('Make persistent disk')} - (${(modifiedVolumesHotplug ?? [])
      .map((volume) => volume?.name)
      .join(', ')})`,
  },
  {
    ...createProps(VirtualMachineDetailsTab.Details),
    hasPendingChange: modifiedVSOCK,
    label: t('Enable VSOCK'),
  },
  {
    ...createProps(VirtualMachineDetailsTab.Details),
    hasPendingChange: modifiedGuestSystemAccessLog,
    label: t('Guest system log access'),
  },
];
