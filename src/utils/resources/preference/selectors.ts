import type { V1beta1VirtualMachinePreference } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';

export const getPreferredDiskBus = (
  preference?: V1beta1VirtualMachinePreference,
): string | undefined => preference?.spec?.devices?.preferredDiskBus;

export const getPreferredInterfaceModel = (
  preference?: V1beta1VirtualMachinePreference,
): string | undefined => preference?.spec?.devices?.preferredInterfaceModel;

export const getPreferredPanicDeviceModel = (
  preference?: V1beta1VirtualMachinePreference,
): string | undefined => preference?.spec?.devices?.preferredPanicDeviceModel;
