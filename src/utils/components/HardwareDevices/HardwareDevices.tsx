import { type FC } from 'react';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { hasS390xArchitecture } from '@kubevirt-utils/resources/vm/utils/architecture';
import {
  getGPUDevices,
  getHostDevices,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import {
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
} from '@patternfly/react-core';

import { useModal } from '../ModalProvider/ModalProvider';
import HardwareDevicesHeadlessMode from './HardwareDevicesHeadlessMode';
import HardwareDevicesTable from './HardwareDevicesTable';
import HardwareDeviceTitle from './HardwareDeviceTitle';
import HardwareDevicesModal from './modal/HardwareDevicesModal';
import { HARDWARE_DEVICE_TYPE } from './utils/constants';

type HardwareDevicesProps = {
  canEdit?: boolean;
  hideEdit?: boolean;
  onSubmit?: (vm: V1VirtualMachine) => Promise<V1VirtualMachine | void>;
  vm: V1VirtualMachine;
  vmi?: V1VirtualMachineInstance;
};

const HardwareDevices: FC<HardwareDevicesProps> = ({
  canEdit = true,
  hideEdit = false,
  onSubmit,
  vm,
  vmi,
}) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();

  const hostDevices = getHostDevices(vm);
  const gpus = getGPUDevices(vm);
  const vmHasS390xArchitecture = hasS390xArchitecture(vm);

  const onEditGPU = (): void => {
    createModal(({ isOpen, onClose }) => (
      <HardwareDevicesModal
        btnText={t('Add GPU device')}
        headerText={t('GPU devices')}
        initialDevices={gpus}
        isOpen={isOpen}
        onClose={onClose}
        onSubmit={onSubmit}
        type={HARDWARE_DEVICE_TYPE.GPUS}
        vm={vm}
        vmi={vmi}
      />
    ));
  };

  const onEditHostDevices = (): void => {
    createModal(({ isOpen, onClose }) => (
      <HardwareDevicesModal
        btnText={t('Add host device')}
        headerText={t('Host devices')}
        initialDevices={hostDevices}
        isOpen={isOpen}
        onClose={onClose}
        onSubmit={onSubmit}
        type={HARDWARE_DEVICE_TYPE.HOST_DEVICES}
        vm={vm}
        vmi={vmi}
      />
    ));
  };

  return (
    <DescriptionList>
      {!vmHasS390xArchitecture && (
        <DescriptionListGroup>
          <HardwareDeviceTitle
            canEdit={canEdit}
            hideEdit={hideEdit}
            onClick={onEditGPU}
            title={t('GPU devices')}
          />
          <DescriptionListDescription>
            <HardwareDevicesTable devices={gpus} />
          </DescriptionListDescription>
        </DescriptionListGroup>
      )}

      <DescriptionListGroup>
        <HardwareDeviceTitle
          canEdit={canEdit}
          hideEdit={hideEdit}
          onClick={onEditHostDevices}
          title={t('Host devices')}
        />
        <DescriptionListDescription>
          <HardwareDevicesTable devices={hostDevices} />
        </DescriptionListDescription>
      </DescriptionListGroup>
      {canEdit && !hideEdit && <HardwareDevicesHeadlessMode onSubmit={onSubmit} vm={vm} />}
    </DescriptionList>
  );
};

export default HardwareDevices;
