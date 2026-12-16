import type { TFunction } from 'i18next';

import type {
  V1beta1VirtualMachinePreference,
  V1Disk,
  V1Interface,
  V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { InterfaceTypes } from '@kubevirt-utils/components/DiskModal/utils/types';
import { interfaceModelType } from '@kubevirt-utils/components/NetworkInterfaceModal/utils/constants';

import {
  getVirtIORecommendations,
  hasNonVirtioDisk,
  hasNonVirtioInterface,
  shouldShowVirtIORecommendations,
  switchDisksToVirtio,
  switchInterfacesToVirtio,
} from './virtioUtils';

const t = ((key: string) => key) as TFunction;

const preference = (
  preferredDiskBus?: string,
  preferredInterfaceModel?: string,
): V1beta1VirtualMachinePreference => ({
  spec: {
    devices: {
      preferredDiskBus,
      preferredInterfaceModel,
    },
  },
});

const vmWithDevices = (disks: V1Disk[], interfaces: V1Interface[] = []): V1VirtualMachine => ({
  spec: {
    template: {
      spec: {
        domain: {
          devices: {
            disks,
            interfaces,
          },
        },
      },
    },
  },
});

const sataPreference = preference(InterfaceTypes.SATA, interfaceModelType.E1000E);
const virtioPreference = preference(InterfaceTypes.VIRTIO, interfaceModelType.VIRTIO);

describe('virtioUtils', () => {
  it('detects an explicit non-VirtIO disk or NIC without a preference', () => {
    const vm = vmWithDevices(
      [{ disk: { bus: InterfaceTypes.SATA }, name: 'rootdisk' }],
      [{ model: interfaceModelType.E1000E, name: 'default' }],
    );

    expect(hasNonVirtioDisk(vm)).toBe(true);
    expect(hasNonVirtioInterface(vm)).toBe(true);
  });

  it('uses the preference when the draft leaves disk bus and NIC model unset', () => {
    const vm = vmWithDevices(
      [{ bootOrder: 1, name: 'rootdisk' }],
      [{ masquerade: {}, name: 'default' }],
    );

    expect(hasNonVirtioDisk(vm, sataPreference)).toBe(true);
    expect(hasNonVirtioInterface(vm, sataPreference)).toBe(true);
    expect(hasNonVirtioDisk(vm, virtioPreference)).toBe(false);
    expect(hasNonVirtioInterface(vm, virtioPreference)).toBe(false);
    expect(hasNonVirtioDisk(vm)).toBe(false);
    expect(hasNonVirtioInterface(vm)).toBe(false);
  });

  it('lets an explicit draft bus or model override the preference', () => {
    const virtioDraft = vmWithDevices(
      [{ disk: { bus: InterfaceTypes.VIRTIO }, name: 'rootdisk' }],
      [{ model: interfaceModelType.VIRTIO, name: 'default' }],
    );
    const sataDraft = vmWithDevices(
      [{ disk: { bus: InterfaceTypes.SATA }, name: 'rootdisk' }],
      [{ model: interfaceModelType.E1000E, name: 'default' }],
    );

    expect(hasNonVirtioDisk(virtioDraft, sataPreference)).toBe(false);
    expect(hasNonVirtioInterface(virtioDraft, sataPreference)).toBe(false);
    expect(hasNonVirtioDisk(sataDraft, virtioPreference)).toBe(true);
    expect(hasNonVirtioInterface(sataDraft, virtioPreference)).toBe(true);
  });

  it('ignores CD-ROM SATA even when the preference prefers SATA', () => {
    const vm = vmWithDevices(
      [{ cdrom: { bus: InterfaceTypes.SATA }, name: 'windows-drivers-disk' }],
      [],
    );

    expect(hasNonVirtioDisk(vm, sataPreference)).toBe(false);
    expect(switchDisksToVirtio(vm, sataPreference).spec.template.spec.domain.devices.disks).toEqual(
      vm.spec.template.spec.domain.devices.disks,
    );
  });

  it('writes VirtIO onto preference-only disks and NICs, including an unset NIC model', () => {
    const vm = vmWithDevices(
      [
        { bootOrder: 1, name: 'rootdisk' },
        { cdrom: { bus: InterfaceTypes.SATA }, name: 'windows-drivers-disk' },
      ],
      [{ masquerade: {}, name: 'default' }],
    );

    const switchedDisks = switchDisksToVirtio(vm, sataPreference);
    expect(switchedDisks.spec.template.spec.domain.devices.disks).toEqual([
      { bootOrder: 1, disk: { bus: InterfaceTypes.VIRTIO }, name: 'rootdisk' },
      { cdrom: { bus: InterfaceTypes.SATA }, name: 'windows-drivers-disk' },
    ]);
    expect(hasNonVirtioDisk(switchedDisks, sataPreference)).toBe(false);

    const switchedInterfaces = switchInterfacesToVirtio(vm, sataPreference);
    expect(switchedInterfaces.spec.template.spec.domain.devices.interfaces).toEqual([
      { masquerade: {}, model: interfaceModelType.VIRTIO, name: 'default' },
    ]);
    expect(hasNonVirtioInterface(switchedInterfaces, sataPreference)).toBe(false);
  });

  it('hides recommendations for clone and for a missing VM', () => {
    const vm = vmWithDevices([{ disk: { bus: InterfaceTypes.SATA }, name: 'rootdisk' }]);

    expect(shouldShowVirtIORecommendations(vm)).toBe(true);
    expect(shouldShowVirtIORecommendations(vm, sataPreference, true)).toBe(false);
    expect(shouldShowVirtIORecommendations(null, sataPreference)).toBe(false);
  });

  it('exposes preference-aware recommendations and switch actions', () => {
    const vm = vmWithDevices([{ name: 'rootdisk' }], [{ name: 'default' }]);
    const recommendations = getVirtIORecommendations(t, vm, sataPreference);

    expect(recommendations.disk.shouldShow).toBe(true);
    expect(recommendations.network.shouldShow).toBe(true);
    expect(
      recommendations.disk.switchToVirtio(vm).spec.template.spec.domain.devices.disks[0],
    ).toEqual({
      disk: { bus: InterfaceTypes.VIRTIO },
      name: 'rootdisk',
    });
    expect(
      recommendations.network.switchToVirtio(vm).spec.template.spec.domain.devices.interfaces[0],
    ).toEqual({
      model: interfaceModelType.VIRTIO,
      name: 'default',
    });
  });
});
