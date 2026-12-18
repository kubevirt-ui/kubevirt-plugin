import { type FC } from 'react';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import HardwareDevicesModal from '@kubevirt-utils/components/HardwareDevices/modal/HardwareDevicesModal';
import { HARDWARE_DEVICE_TYPE } from '@kubevirt-utils/components/HardwareDevices/utils/constants';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getHostDevices } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { updateHardwareDevices } from '@virtualmachines/details/tabs/configuration/details/utils/vmPatchUtils';

import '../../../../TopologyVMDetailsPanel.scss';

type VMHostDevicesDetailsItemProps = {
  vm: V1VirtualMachine;
  vmi: V1VirtualMachineInstance;
};

const VMHostDevicesDetailsItem: FC<VMHostDevicesDetailsItemProps> = ({ vm, vmi }) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();

  const hostDevices = getHostDevices(vm);
  const hostDevicesCount = getHostDevices(vm)?.length || [].length;

  const onEditHostDevices = (): void => {
    createModal(({ isOpen, onClose }) => (
      <HardwareDevicesModal
        btnText={t('Add host device')}
        headerText={t('Host devices')}
        initialDevices={hostDevices}
        isOpen={isOpen}
        onClose={onClose}
        onSubmit={(updatedVM) =>
          updateHardwareDevices(HARDWARE_DEVICE_TYPE.HOST_DEVICES, updatedVM)
        }
        type={HARDWARE_DEVICE_TYPE.HOST_DEVICES}
        vm={vm}
        vmi={vmi}
      />
    ));
  };

  return (
    <DescriptionItem
      className="topology-vm-details-panel__item"
      descriptionData={
        <span>
          {t('{{hostDevicesCount}} host devices', {
            hostDevicesCount,
          })}
        </span>
      }
      descriptionHeader={<span id="host-devices">{t('Host devices')}</span>}
      isEdit
      onEditClick={onEditHostDevices}
    />
  );
};

export default VMHostDevicesDetailsItem;
