import { UPLOAD_PROGRESS_STATUS } from '../constants';
import { useInFlightToastStore } from '../inFlightToastStore';

import {
  getBootableVolumeUploadKey,
  getExportDiskUploadKey,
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

export const describeWizardCancelTests = (): void => {
  describe('cancelWizardPendingUploads', () => {
    it('should cancel registered wizard uploads without canceling other VM uploads', async () => {
      const wizardDiskUploadKey = getVmDiskUploadKey(CLUSTER, NAMESPACE, VM_NAME, VM_DISK_NAME);
      const wizardCdromUploadKey = getVmCdromUploadKey(CLUSTER, NAMESPACE, VM_NAME, CDROM_NAME);
      const otherVmCdromUploadKey = getVmCdromUploadKey(
        CLUSTER,
        NAMESPACE,
        OTHER_VM_NAME,
        CDROM_NAME,
      );
      const bootableVolumeUploadKey = getBootableVolumeUploadKey(
        BOOTABLE_VOLUME_NAMESPACE,
        BOOTABLE_VOLUME_NAME,
      );
      const exportDiskUploadKey = getExportDiskUploadKey(CLUSTER, NAMESPACE, 'export-pvc');
      const wizardDiskCancel = jest.fn(async () => undefined);
      const wizardCdromCancel = jest.fn(async () => undefined);
      const otherVmCdromCancel = jest.fn(async () => undefined);
      const bootableCancel = jest.fn(async () => undefined);
      const exportDiskCancel = jest.fn(async () => undefined);

      useInFlightToastStore.getState().uploads.actions?.startUpload(wizardDiskUploadKey, {
        cancelUpload: wizardDiskCancel,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().uploads.actions?.startUpload(wizardCdromUploadKey, {
        cancelUpload: wizardCdromCancel,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().uploads.actions?.startUpload(otherVmCdromUploadKey, {
        cancelUpload: otherVmCdromCancel,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().uploads.actions?.startUpload(bootableVolumeUploadKey, {
        cancelUpload: bootableCancel,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().exportDisk.actions?.startUpload(exportDiskUploadKey, {
        cluster: CLUSTER,
        entry: { cancelUpload: exportDiskCancel, fileName: FILE_IMAGE_ISO },
        pod: { metadata: { name: 'export-pod', namespace: NAMESPACE } } as never,
        pvcName: 'export-pvc',
        secretName: 'export-secret',
      });

      await useInFlightToastStore
        .getState()
        .uploads.actions?.cancelWizardPendingUploads([
          wizardDiskUploadKey,
          wizardCdromUploadKey,
          bootableVolumeUploadKey,
        ]);

      expect(wizardDiskCancel).toHaveBeenCalledTimes(1);
      expect(wizardCdromCancel).toHaveBeenCalledTimes(1);
      expect(bootableCancel).toHaveBeenCalledTimes(1);
      expect(otherVmCdromCancel).not.toHaveBeenCalled();
      expect(exportDiskCancel).not.toHaveBeenCalled();
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(wizardDiskUploadKey),
      ).toBeUndefined();
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(wizardCdromUploadKey),
      ).toBeUndefined();
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(bootableVolumeUploadKey),
      ).toBeUndefined();
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(otherVmCdromUploadKey)?.status,
      ).toBe(UPLOAD_PROGRESS_STATUS.UPLOADING);
      expect(
        useInFlightToastStore.getState().exportDisk.actions?.getUpload(exportDiskUploadKey)?.status,
      ).toBe(UPLOAD_PROGRESS_STATUS.UPLOADING);
    });

    it('should cancel bootable-volume uploads when no draft VM is provided', async () => {
      const bootableVolumeUploadKey = getBootableVolumeUploadKey(
        BOOTABLE_VOLUME_NAMESPACE,
        BOOTABLE_VOLUME_NAME,
      );
      const otherVmCdromUploadKey = getVmCdromUploadKey(
        CLUSTER,
        NAMESPACE,
        OTHER_VM_NAME,
        CDROM_NAME,
      );
      const bootableCancel = jest.fn(async () => undefined);
      const otherVmCdromCancel = jest.fn(async () => undefined);

      useInFlightToastStore.getState().uploads.actions?.startUpload(bootableVolumeUploadKey, {
        cancelUpload: bootableCancel,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().uploads.actions?.startUpload(otherVmCdromUploadKey, {
        cancelUpload: otherVmCdromCancel,
        fileName: FILE_IMAGE_ISO,
      });

      await useInFlightToastStore
        .getState()
        .uploads.actions?.cancelWizardPendingUploads([bootableVolumeUploadKey]);

      expect(bootableCancel).toHaveBeenCalledTimes(1);
      expect(otherVmCdromCancel).not.toHaveBeenCalled();
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(bootableVolumeUploadKey),
      ).toBeUndefined();
      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(otherVmCdromUploadKey)?.status,
      ).toBe(UPLOAD_PROGRESS_STATUS.UPLOADING);
    });
  });
};
