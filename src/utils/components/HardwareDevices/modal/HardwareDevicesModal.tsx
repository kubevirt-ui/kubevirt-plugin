import { type FC, useState } from 'react';

import {
  type V1GPU,
  type V1HostDevice,
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { produceVMDevices } from '@kubevirt-utils/components/DiskModal/utils/vmProducers';
import ModalPendingChangesAlert from '@kubevirt-utils/components/PendingChanges/ModalPendingChangesAlert/ModalPendingChangesAlert';
import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { isEqualObject } from '@kubevirt-utils/utils/isEqualObject';
import { generatePrettyName } from '@kubevirt-utils/utils/nameGenerators';
import { getNoModalChangesTooltip } from '@kubevirt-utils/utils/text';
import { Button, ButtonVariant, FormGroup, Grid, GridItem } from '@patternfly/react-core';
import { MinusCircleIcon, PlusCircleIcon } from '@patternfly/react-icons';

import DeviceNameSelect from '../form/DeviceNameSelect';
import NameFormField from '../form/NameFormField';
import useHCPermittedHostDevices from '../hooks/useHCPermittedHostDevices';
import { type HARDWARE_DEVICE_TYPE, type HardwareDeviceModalRow } from '../utils/constants';
import { getInitialDevices } from '../utils/helpers';
import HardwareDeviceModalDescription from './HardwareDeviceModalDescription';

import '../hardware-devices-table.scss';

type HardwareDevicesModalProps = {
  btnText: string;
  headerText: string;
  initialDevices: V1GPU[] | V1HostDevice[];
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (updatedVM: V1VirtualMachine) => Promise<V1VirtualMachine | void>;
  type: HARDWARE_DEVICE_TYPE.GPUS | HARDWARE_DEVICE_TYPE.HOST_DEVICES;
  vm: V1VirtualMachine;
  vmi?: V1VirtualMachineInstance;
};

const HardwareDevicesModal: FC<HardwareDevicesModalProps> = ({
  btnText,
  headerText,
  initialDevices,
  isOpen,
  onClose,
  onSubmit,
  type,
  vm,
  vmi,
}) => {
  const { t } = useKubevirtTranslation();
  const initialDeviceRows = getInitialDevices(initialDevices, type);
  const [devices, setDevices] = useState<HardwareDeviceModalRow[]>(initialDeviceRows);
  const { permittedHostDevices } = useHCPermittedHostDevices();

  const onAddDevice = (): void => {
    setDevices((listDevices) => [
      ...listDevices,
      { deviceIndex: devices.length, deviceName: '', name: generatePrettyName(type) },
    ]);
  };

  const onDelete = (index: number): void => {
    setDevices((listDevices) =>
      listDevices
        ?.filter((device) => device?.deviceIndex !== index)
        .map((device, deviceIndex) => ({ ...device, deviceIndex })),
    );
  };

  const hasEmptyDeviceName = devices.some((device) => isEmpty(device?.deviceName));
  const noChangesMade = isEqualObject(devices, initialDeviceRows);

  const toK8sDevice = ({ deviceName, name }: HardwareDeviceModalRow): V1GPU | V1HostDevice => ({
    deviceName,
    name,
  });

  const updatedVM = produceVMDevices(vm, (vmDraft: V1VirtualMachine) => {
    vmDraft.spec.template.spec.domain.devices[type] = isEmpty(devices)
      ? null
      : devices.map(toK8sDevice);
  });

  return (
    <TabModal
      headerText={headerText}
      isDisabled={hasEmptyDeviceName || noChangesMade}
      isOpen={isOpen}
      obj={updatedVM}
      onClose={onClose}
      onSubmit={onSubmit}
      shouldWrapInForm
      submitDisabledTooltip={
        hasEmptyDeviceName ? t("Device name can't be empty.") : getNoModalChangesTooltip(t)
      }
    >
      {vmi && <ModalPendingChangesAlert />}
      <HardwareDeviceModalDescription type={type} />
      {devices.map(({ deviceIndex, deviceName, name }) => (
        <Grid hasGutter key={deviceIndex}>
          <GridItem span={5}>
            <NameFormField
              index={deviceIndex}
              name={name}
              setName={(newName: string) => {
                setDevices((prevDevices) => {
                  const newDevices = [...prevDevices];
                  newDevices[deviceIndex] = { ...newDevices[deviceIndex], name: newName };
                  return newDevices;
                });
              }}
            />
          </GridItem>
          <GridItem span={5}>
            <DeviceNameSelect
              deviceName={deviceName}
              index={deviceIndex}
              permittedHostDevices={permittedHostDevices}
              setDeviceName={(newDeviceName: string) => {
                setDevices((prevDevices) => {
                  const newDevices = [...prevDevices];
                  newDevices[deviceIndex] = {
                    ...newDevices[deviceIndex],
                    deviceName: newDeviceName,
                  };
                  return newDevices;
                });
              }}
            />
          </GridItem>
          <GridItem className="hardware-devices-form-button" span={2}>
            <Button
              icon={<MinusCircleIcon />}
              onClick={() => onDelete(deviceIndex)}
              variant={ButtonVariant.plain}
            />
          </GridItem>
        </Grid>
      ))}
      <FormGroup fieldId="add-button">
        <Button
          className="pf-m-link--align-left"
          icon={<PlusCircleIcon />}
          onClick={onAddDevice}
          variant={ButtonVariant.link}
        >
          {btnText}
        </Button>
      </FormGroup>
    </TabModal>
  );
};

export default HardwareDevicesModal;
