import { type TFunction } from 'i18next';
import produce from 'immer';

import {
  type V1beta1VirtualMachinePreference,
  type V1Disk,
  type V1Interface,
  type V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { InterfaceTypes } from '@kubevirt-utils/components/DiskModal/utils/types';
import { interfaceModelType } from '@kubevirt-utils/components/NetworkInterfaceModal/utils/constants';
import {
  getPreferredDiskBus,
  getPreferredInterfaceModel,
} from '@kubevirt-utils/resources/preference/selectors';
import { diskTypes } from '@kubevirt-utils/resources/vm/utils/disk/constants';
import { getDiskDrive } from '@kubevirt-utils/resources/vm/utils/disk/selectors';
import {
  getDisks,
  getInterfaces,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { ensurePath } from '@kubevirt-utils/utils/utils';

export type VirtIORecommendationKind = 'disk' | 'network';

type VirtIORecommendation = {
  description: string;
  shouldShow: boolean;
  switchToVirtio: (vm: V1VirtualMachine) => V1VirtualMachine;
  title: string;
};

const isNonVirtioValue = (value: string | undefined, virtioValue: string): boolean =>
  Boolean(value) && value !== virtioValue;

const effectiveDiskBus = (disk: V1Disk, preferredDiskBus?: string): string | undefined => {
  if (!disk || getDiskDrive(disk) !== diskTypes.disk) return undefined;

  return disk.disk?.bus ?? preferredDiskBus;
};

const effectiveInterfaceModel = (
  iface: V1Interface,
  preferredInterfaceModel?: string,
): string | undefined => iface?.model ?? preferredInterfaceModel;

export const getVirtIORecommendations = (
  t: TFunction,
  vm: V1VirtualMachine,
  preference?: V1beta1VirtualMachinePreference,
): Record<VirtIORecommendationKind, VirtIORecommendation> => ({
  disk: {
    description: t(
      'VirtIO provides the best performance. Switch disk interfaces to VirtIO unless guest drivers are unavailable.',
    ),
    shouldShow: hasNonVirtioDisk(vm, preference),
    switchToVirtio: (currentVM) => switchDisksToVirtio(currentVM, preference),
    title: t('Non-VirtIO disk interfaces detected'),
  },
  network: {
    description: t(
      'VirtIO provides the best performance. Switch network interfaces to VirtIO unless guest drivers are unavailable.',
    ),
    shouldShow: hasNonVirtioInterface(vm, preference),
    switchToVirtio: (currentVM) => switchInterfacesToVirtio(currentVM, preference),
    title: t('Non-VirtIO network interfaces detected'),
  },
});

export const hasNonVirtioDisk = (
  vm: V1VirtualMachine,
  preference?: V1beta1VirtualMachinePreference,
): boolean => {
  const preferredDiskBus = getPreferredDiskBus(preference);

  return (getDisks(vm) ?? []).some((disk) =>
    isNonVirtioValue(effectiveDiskBus(disk, preferredDiskBus), InterfaceTypes.VIRTIO),
  );
};

export const hasNonVirtioInterface = (
  vm: V1VirtualMachine,
  preference?: V1beta1VirtualMachinePreference,
): boolean => {
  const preferredInterfaceModel = getPreferredInterfaceModel(preference);

  return (getInterfaces(vm) ?? []).some((iface) =>
    isNonVirtioValue(
      effectiveInterfaceModel(iface, preferredInterfaceModel),
      interfaceModelType.VIRTIO,
    ),
  );
};

export const shouldShowVirtIORecommendations = (
  vm?: V1VirtualMachine | null,
  preference?: V1beta1VirtualMachinePreference,
  isCloneMethod = false,
): boolean =>
  !isCloneMethod &&
  vm != null &&
  (hasNonVirtioDisk(vm, preference) || hasNonVirtioInterface(vm, preference));

export const switchDisksToVirtio = (
  vm: V1VirtualMachine,
  preference?: V1beta1VirtualMachinePreference,
): V1VirtualMachine => {
  const preferredDiskBus = getPreferredDiskBus(preference);

  return produce(vm, (draft) => {
    ensurePath(draft, 'spec.template.spec.domain.devices');
    draft.spec.template.spec.domain.devices.disks = (getDisks(vm) ?? []).map((disk) =>
      isNonVirtioValue(effectiveDiskBus(disk, preferredDiskBus), InterfaceTypes.VIRTIO)
        ? { ...disk, disk: { ...disk.disk, bus: InterfaceTypes.VIRTIO } }
        : disk,
    );
  });
};

export const switchInterfacesToVirtio = (
  vm: V1VirtualMachine,
  preference?: V1beta1VirtualMachinePreference,
): V1VirtualMachine => {
  const preferredInterfaceModel = getPreferredInterfaceModel(preference);

  return produce(vm, (draft) => {
    ensurePath(draft, 'spec.template.spec.domain.devices');
    draft.spec.template.spec.domain.devices.interfaces = (getInterfaces(vm) ?? []).map((iface) =>
      isNonVirtioValue(
        effectiveInterfaceModel(iface, preferredInterfaceModel),
        interfaceModelType.VIRTIO,
      )
        ? { ...iface, model: interfaceModelType.VIRTIO }
        : iface,
    );
  });
};
