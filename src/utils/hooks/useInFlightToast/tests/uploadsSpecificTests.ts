import { cancelUploadPVC } from '@kubevirt-utils/hooks/useCDIUpload/utils';

import { UPLOAD_PROGRESS_STATUS } from '../constants';
import { useInFlightToastStore } from '../inFlightToastStore';

import { getBootableVolumesListUrl } from '../completion/uploadLinks';
import {
  getBootableVolumeUploadKey,
  getVmCdromUploadKey,
  getVmDiskUploadKey,
} from '../keys/uploadKeys';
import {
  BOOTABLE_VOLUME_NAME,
  BOOTABLE_VOLUME_NAMESPACE,
  CDROM_NAME,
  CLUSTER,
  FILE_IMAGE_ISO,
  NAMESPACE,
  OTHER_VM_NAME,
  VM_DISK_NAME,
  VM_NAME,
} from './inFlightToastStore.test';
import { describeLinkStrippingTests } from './uploadsLinkStrippingTests';
import { describeVmCancelEdgeCases } from './uploadsVmCancelEdgeTests';
import { describeWizardCancelTests } from './uploadsWizardCancelTests';

export const describeUploadsSpecific = (): void => {
  describe('cancelTrackedUpload - bootable volume link stripping', () => {
    it('should strip the bootable volumes list link when a bootable volume upload is aborted', async () => {
      const uploadKey = getBootableVolumeUploadKey(BOOTABLE_VOLUME_NAMESPACE, BOOTABLE_VOLUME_NAME);
      const listLink = {
        label: 'Bootable volume fedora-40',
        url: getBootableVolumesListUrl(BOOTABLE_VOLUME_NAMESPACE),
      };
      const cancelUpload = jest.fn(async () => undefined);

      useInFlightToastStore.getState().uploads.actions?.startUpload(uploadKey, {
        cancelUpload,
        contextLinks: [listLink],
        dvName: BOOTABLE_VOLUME_NAME,
        dvNamespace: BOOTABLE_VOLUME_NAMESPACE,
        fileName: FILE_IMAGE_ISO,
      });

      await useInFlightToastStore.getState().uploads.actions?.cancelTrackedUpload(uploadKey);

      const upload = useInFlightToastStore.getState().uploads.actions?.getUpload(uploadKey);
      expect(upload?.status).toBe(UPLOAD_PROGRESS_STATUS.CANCELED);
      expect(upload?.contextLinks).toEqual([]);
      expect(upload?.omittedLinkUrls).toEqual(expect.arrayContaining([listLink.url]));
    });
  });

  describe('cancelUploadsForVm', () => {
    it('should cancel all vm-disk and vm-cdrom uploads for the VM', async () => {
      const diskUploadKey = getVmDiskUploadKey(CLUSTER, NAMESPACE, VM_NAME, VM_DISK_NAME);
      const cdromUploadKey = getVmCdromUploadKey(CLUSTER, NAMESPACE, VM_NAME, CDROM_NAME);
      const bootableVolumeUploadKey = getBootableVolumeUploadKey(
        BOOTABLE_VOLUME_NAMESPACE,
        BOOTABLE_VOLUME_NAME,
      );
      const otherVmUploadKey = getVmDiskUploadKey(CLUSTER, NAMESPACE, OTHER_VM_NAME, VM_DISK_NAME);
      const diskCancelUpload = jest.fn(async () => undefined);
      const cdromCancelUpload = jest.fn(async () => undefined);
      const bootableCancelUpload = jest.fn(async () => undefined);
      const otherVmCancelUpload = jest.fn(async () => undefined);

      useInFlightToastStore.getState().uploads.actions?.startUpload(diskUploadKey, {
        cancelUpload: diskCancelUpload,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().uploads.actions?.startUpload(cdromUploadKey, {
        cancelUpload: cdromCancelUpload,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().uploads.actions?.startUpload(bootableVolumeUploadKey, {
        cancelUpload: bootableCancelUpload,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().uploads.actions?.startUpload(otherVmUploadKey, {
        cancelUpload: otherVmCancelUpload,
        fileName: FILE_IMAGE_ISO,
      });

      await useInFlightToastStore
        .getState()
        .uploads.actions?.cancelUploadsForVm(CLUSTER, NAMESPACE, VM_NAME);

      expect(diskCancelUpload).toHaveBeenCalledTimes(1);
      expect(cdromCancelUpload).toHaveBeenCalledTimes(1);
      expect(bootableCancelUpload).not.toHaveBeenCalled();
      expect(otherVmCancelUpload).not.toHaveBeenCalled();
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(diskUploadKey)?.status,
      ).toBe(UPLOAD_PROGRESS_STATUS.CANCELED);
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(cdromUploadKey)?.status,
      ).toBe(UPLOAD_PROGRESS_STATUS.CANCELED);
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(bootableVolumeUploadKey)
          ?.status,
      ).toBe(UPLOAD_PROGRESS_STATUS.UPLOADING);
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(otherVmUploadKey)?.status,
      ).toBe(UPLOAD_PROGRESS_STATUS.UPLOADING);
    });

    it('should no-op when no uploads match the VM', async () => {
      await useInFlightToastStore
        .getState()
        .uploads.actions?.cancelUploadsForVm(CLUSTER, NAMESPACE, VM_NAME);

      expect(cancelUploadPVC).not.toHaveBeenCalled();
    });

    it('should not cancel completed uploads for the VM', async () => {
      const diskUploadKey = getVmDiskUploadKey(CLUSTER, NAMESPACE, VM_NAME, VM_DISK_NAME);
      const diskCancelUpload = jest.fn(async () => undefined);

      useInFlightToastStore.getState().uploads.actions?.startUpload(diskUploadKey, {
        cancelUpload: diskCancelUpload,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().uploads.actions?.completeUpload(diskUploadKey);

      await useInFlightToastStore
        .getState()
        .uploads.actions?.cancelUploadsForVm(CLUSTER, NAMESPACE, VM_NAME);

      expect(diskCancelUpload).not.toHaveBeenCalled();
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(diskUploadKey)?.status,
      ).toBe(UPLOAD_PROGRESS_STATUS.SUCCESS);
    });

    describeVmCancelEdgeCases();
  });

  describeWizardCancelTests();

  describeLinkStrippingTests();
};
