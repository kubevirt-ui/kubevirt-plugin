import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getVMIDevices, getVMIVolumes } from '@kubevirt-utils/resources/vmi/utils/selectors';

import { CLOUD_IDENTITY_VOLUME_NAME } from '../constants/constants';
import { getChanged } from './vm';

export const isAppliedToVMI = (vm: V1VirtualMachine, vmi?: V1VirtualMachineInstance): boolean => {
  if (!vmi || getChanged(vm, vmi)) return false;

  const hasTokenVolume = getVMIVolumes(vmi)?.some(
    ({ containerPath, name }) => name === CLOUD_IDENTITY_VOLUME_NAME && Boolean(containerPath),
  );
  const hasTokenFilesystem = getVMIDevices(vmi)?.filesystems?.some(
    ({ name, virtiofs }) => name === CLOUD_IDENTITY_VOLUME_NAME && Boolean(virtiofs),
  );

  return Boolean(hasTokenVolume && hasTokenFilesystem);
};
