import { useInFlightToastStore } from '../inFlightToastStore';

import { getBootableVolumeUrl } from '../completion/uploadLinks';
import { getBootableVolumeUploadKey } from '../keys/uploadKeys';
import {
  BOOTABLE_VOLUME_NAME,
  BOOTABLE_VOLUME_NAMESPACE,
  DV_NAME,
  FILE_IMAGE_ISO,
  NAMESPACE,
} from './inFlightToastStore.test';

export const describeLinkStrippingTests = (): void => {
  describe('stripBootableVolumeLinks', () => {
    it('should remove the success link after the bootable volume is deleted', () => {
      const uploadKey = getBootableVolumeUploadKey(BOOTABLE_VOLUME_NAMESPACE, BOOTABLE_VOLUME_NAME);
      const volumeUrl = getBootableVolumeUrl(BOOTABLE_VOLUME_NAME, BOOTABLE_VOLUME_NAMESPACE);

      useInFlightToastStore
        .getState()
        .uploads.actions?.startUpload(uploadKey, { fileName: FILE_IMAGE_ISO });
      useInFlightToastStore.getState().uploads.actions?.completeUpload(uploadKey, {
        successLinks: [{ label: 'View bootable volume', url: volumeUrl }],
      });

      useInFlightToastStore
        .getState()
        .uploads.actions?.stripBootableVolumeLinks(BOOTABLE_VOLUME_NAMESPACE, BOOTABLE_VOLUME_NAME);

      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(uploadKey)?.successLinks,
      ).toEqual([]);
    });
  });

  describe('stripDataVolumeLinksForResource', () => {
    it('should remove the bootable volume success link when its DataVolume is deleted', () => {
      const uploadKey = getBootableVolumeUploadKey(NAMESPACE, BOOTABLE_VOLUME_NAME);
      const volumeUrl = getBootableVolumeUrl(BOOTABLE_VOLUME_NAME, NAMESPACE);

      useInFlightToastStore.getState().uploads.actions?.startUpload(uploadKey, {
        dvName: DV_NAME,
        dvNamespace: NAMESPACE,
        fileName: FILE_IMAGE_ISO,
      });
      useInFlightToastStore.getState().uploads.actions?.completeUpload(uploadKey, {
        successLinks: [{ label: 'View bootable volume', url: volumeUrl }],
      });

      useInFlightToastStore
        .getState()
        .uploads.actions?.stripDataVolumeLinksForResource(DV_NAME, NAMESPACE);

      expect(
        useInFlightToastStore.getState().uploads.actions?.getUpload(uploadKey)?.successLinks,
      ).toEqual([]);
    });
  });
};
