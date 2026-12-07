import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';

import {
  convertYAMLUserDataObject,
  getCloudInitVolume,
} from '../CloudinitModal/utils/cloudinit-utils';
import { cmdIsSSHInjection } from '../SSHSecretModal/utils/sshSecretHelpers';

export const hasDynamicSSHInjectionCommand = (vm: V1VirtualMachine): boolean => {
  const cloudInitVolume = getCloudInitVolume(vm);
  const userData = convertYAMLUserDataObject(
    cloudInitVolume?.cloudInitNoCloud?.userData ?? cloudInitVolume?.cloudInitConfigDrive?.userData,
  );

  return !!userData?.runcmd?.find(cmdIsSSHInjection);
};
