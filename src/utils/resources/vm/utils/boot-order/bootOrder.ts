import unionBy from 'lodash/unionBy';

import {
  type V1Disk,
  type V1Interface,
  type V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { CLOUDINITDISK } from '@kubevirt-utils/constants/constants';
import { getPrintableDiskDrive } from '@kubevirt-utils/resources/vm/utils/disk/selectors';
import {
  getDisks,
  getInterfaces,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';

/**
 * @date 3/20/2022 - 11:34:56 AM
 *
 * @export
 * @typedef {BootableDeviceType}
 */
export type BootableDeviceType = {
  type: string;
  typeLabel: string;
  value: V1Disk | V1Interface;
};

/**
 * @date 3/20/2022 - 11:34:56 AM
 *
 * @export
 * @enum {number}
 */
export enum DeviceType {
  DISK = 'DISK',
  NIC = 'NIC',
}

/**
 * Transform disk and nics into BootableDeviceType[]
 * @date 3/20/2022 - 11:34:56 AM
 *
 * @param {V1Disk[]} [disks=[]] - disks
 * @param {V1Interface[]} [nics=[]] - nics
 * @returns {BootableDeviceType[]}
 */
export const transformDevices = (
  disks: V1Disk[] = [],
  nics: V1Interface[] = [],
): BootableDeviceType[] => {
  const transformedDisks = disks?.map((disk) => ({
    type: DeviceType.DISK,
    typeLabel: getPrintableDiskDrive(disk),
    value: disk,
  }));
  const transformedNics = nics?.map((nic) => ({
    type: DeviceType.NIC,
    typeLabel: DeviceType.NIC,
    value: nic,
  }));

  return [...transformedDisks, ...transformedNics];
};

export const sortBootOrder = (a: BootableDeviceType, b: BootableDeviceType): number => {
  if (a?.value?.bootOrder && b?.value?.bootOrder) {
    return a.value.bootOrder - b.value.bootOrder;
  }

  if (a?.value?.bootOrder) {
    return -1;
  }

  if (b?.value?.bootOrder) {
    return 1;
  }

  return 0;
};
export const getSortedBootableDevices = ({
  instanceTypeVM,
  vm,
}: {
  instanceTypeVM: V1VirtualMachine;
  vm: V1VirtualMachine;
}): BootableDeviceType[] | undefined => {
  const filteredInstanceTypeVMDisks =
    getDisks(instanceTypeVM ?? vm)?.filter((disk) => disk?.name !== CLOUDINITDISK) ?? [];
  const vmDisks = getDisks(vm) ?? [];
  const mergedDisks = unionBy(filteredInstanceTypeVMDisks, vmDisks, 'name') as V1Disk[];
  const interfaces = getInterfaces(vm);
  return transformDevices(mergedDisks, interfaces)?.toSorted(sortBootOrder);
};
