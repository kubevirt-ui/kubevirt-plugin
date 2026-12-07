import { type V1Disk } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  CONTAINER_EPHERMAL,
  DYNAMIC,
  OTHER,
} from '@kubevirt-utils/components/DiskModal/components/utils/constants';
import { VolumeTypes } from '@kubevirt-utils/components/DiskModal/utils/types';
import {
  getDataVolumeSize,
  getDataVolumeStorageClassName,
  getPhase,
  getPVCSize,
  getPVCStorageClassName,
} from '@kubevirt-utils/resources/bootableresources/selectors';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import {
  type DiskRawData,
  type DiskRowDataLayout,
} from '@kubevirt-utils/resources/vm/utils/disk/constants';
import {
  getDataVolumeName,
  getPrintableDiskDrive,
  getPrintableDiskInterface,
  getPVCClaimName,
  hasDataVolume,
  hasPersistentVolumeClaim,
} from '@kubevirt-utils/resources/vm/utils/disk/selectors';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { getHumanizedSize } from '@kubevirt-utils/utils/units';

import { NO_DATA_DASH } from '../constants';

/**
 *  A function for getting disks row data for a VM
 * @param {DiskRawData[]} disks - disks to get row data from
 * @param {V1Disk} bootDisk - the current boot disk of the vm
 * @returns returns DiskRowDataLayout[]
 */
export const getDiskRowDataLayout = (
  disks: DiskRawData[],
  bootDisk: V1Disk,
): DiskRowDataLayout[] => {
  return disks?.map((device) => {
    const { dataVolume, dataVolumeTemplate, disk, pvc, volume } = device;
    const volumeSource = Object.keys(volume).find((key) => key !== 'name');

    const isDiskConfigured = disk && (disk.disk ?? disk.cdrom ?? disk.lun);
    const isSourcePendingCreation = Boolean(dataVolumeTemplate) && !dataVolume && !pvc;

    const diskRowDataObject: DiskRowDataLayout = {
      drive: isEmpty(disk) || !isDiskConfigured ? NO_DATA_DASH : getPrintableDiskDrive(disk),
      hasDataVolume: Boolean(dataVolume),
      hasPVC: Boolean(pvc),
      interface:
        isEmpty(disk) || !isDiskConfigured
          ? NO_DATA_DASH
          : (getPrintableDiskInterface(disk) ?? NO_DATA_DASH),
      isBootDisk: disk?.name === bootDisk?.name,
      isEnvDisk: !!volume?.configMap || !!volume?.secret || !!volume?.serviceAccount,
      isSourcePendingCreation,
      metadata: { name: volume?.name },
      name: volume?.name,
      namespace: getNamespace(pvc),
      serial: disk?.serial,
      size: NO_DATA_DASH,
      source: OTHER,
      storageClass: dataVolumeTemplate?.spec?.storage?.storageClassName ?? NO_DATA_DASH,
    };

    const pvcSize = getPVCSize(pvc);
    const dataVolumeSize = getDataVolumeSize(dataVolume);
    const dataVolumeTemplateSize = dataVolumeTemplate?.spec?.storage?.resources?.requests?.storage;

    const size = getHumanizedSize(pvcSize ?? dataVolumeSize ?? dataVolumeTemplateSize);

    diskRowDataObject.size = size.value === 0 ? NO_DATA_DASH : size.string;

    const source = pvc ?? dataVolume;
    if (source) {
      diskRowDataObject.source = getName(source);
      diskRowDataObject.sourceStatus = getPhase(source);
      diskRowDataObject.storageClass =
        getPVCStorageClassName(pvc) ?? getDataVolumeStorageClassName(dataVolume);
    } else {
      const volumeSourceName = getPVCClaimName(volume) ?? getDataVolumeName(volume);

      if (volumeSourceName) {
        diskRowDataObject.source = volumeSourceName;
        diskRowDataObject.hasDataVolume = hasDataVolume(volume) || Boolean(dataVolumeTemplate);
        diskRowDataObject.hasPVC = hasPersistentVolumeClaim(volume);
      }
    }

    if (volumeSource === VolumeTypes.CONTAINER_DISK) {
      diskRowDataObject.source = CONTAINER_EPHERMAL;
      diskRowDataObject.size = DYNAMIC;
    }

    if (volume.cloudInitNoCloud || volume.cloudInitConfigDrive) {
      diskRowDataObject.size = DYNAMIC;
    }

    return diskRowDataObject;
  });
};
