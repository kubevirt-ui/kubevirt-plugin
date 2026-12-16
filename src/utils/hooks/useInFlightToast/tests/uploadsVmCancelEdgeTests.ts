import { UPLOAD_PROGRESS_STATUS } from '../constants';
import { useInFlightToastStore } from '../inFlightToastStore';

import { getDataVolumeUrl, getVmStorageUrlForIdentity } from '../completion/uploadLinks';
import { getVmCdromUploadKey, getVmDiskUploadKey } from '../keys/uploadKeys';
import {
  CDROM_NAME,
  CLUSTER,
  DV_NAME,
  FILE_IMAGE_ISO,
  NAMESPACE,
  VM_DISK_NAME,
  VM_NAME,
} from './inFlightToastStore.test';

export const describeVmCancelEdgeCases = (): void => {
  it('should strip VM storage and DataVolume links from an already-canceled upload when the VM is deleted', async () => {
    const diskUploadKey = getVmDiskUploadKey(CLUSTER, NAMESPACE, VM_NAME, VM_DISK_NAME);
    const storageUrl = getVmStorageUrlForIdentity(CLUSTER, NAMESPACE, VM_NAME);
    const dataVolumeLink = {
      label: 'View DataVolume',
      url: getDataVolumeUrl(DV_NAME, NAMESPACE),
    };

    useInFlightToastStore.getState().uploads.actions?.startUpload(diskUploadKey, {
      contextLinks: [{ label: 'View disk', url: storageUrl }, dataVolumeLink],
      dvName: DV_NAME,
      dvNamespace: NAMESPACE,
      fileName: FILE_IMAGE_ISO,
    });
    useInFlightToastStore.getState().uploads.actions?.markUploadCanceled(diskUploadKey);

    await useInFlightToastStore
      .getState()
      .uploads.actions?.cancelUploadsForVm(CLUSTER, NAMESPACE, VM_NAME);

    const upload = useInFlightToastStore.getState().uploads.actions?.getUpload(diskUploadKey);
    expect(upload?.status).toBe(UPLOAD_PROGRESS_STATUS.CANCELED);
    expect(upload?.contextLinks).toEqual([]);
  });

  it('should cancel empty-cluster uploads when deleting an ACM fleet VM', async () => {
    const emptyClusterUploadKey = getVmDiskUploadKey('', NAMESPACE, VM_NAME, VM_DISK_NAME);
    const cancelUpload = jest.fn(async () => undefined);

    useInFlightToastStore.getState().uploads.actions?.startUpload(emptyClusterUploadKey, {
      cancelUpload,
      fileName: FILE_IMAGE_ISO,
    });

    await useInFlightToastStore
      .getState()
      .uploads.actions?.cancelUploadsForVm(CLUSTER, NAMESPACE, VM_NAME);

    expect(cancelUpload).toHaveBeenCalledTimes(1);
    expect(
      useInFlightToastStore.getState().uploads.actions?.getUpload(emptyClusterUploadKey)?.status,
    ).toBe(UPLOAD_PROGRESS_STATUS.CANCELED);
  });

  it('should strip the View storage link from an in-progress CD-ROM upload when the VM is deleted', async () => {
    const cdromUploadKey = getVmCdromUploadKey(CLUSTER, NAMESPACE, VM_NAME, CDROM_NAME);
    const storageUrl = getVmStorageUrlForIdentity(CLUSTER, NAMESPACE, VM_NAME);
    const cancelUpload = jest.fn(async () => undefined);

    useInFlightToastStore.getState().uploads.actions?.startUpload(cdromUploadKey, {
      cancelUpload,
      contextLinks: [{ label: 'View test-vm storage', url: storageUrl }],
      fileName: FILE_IMAGE_ISO,
    });

    await useInFlightToastStore
      .getState()
      .uploads.actions?.cancelUploadsForVm(CLUSTER, NAMESPACE, VM_NAME);

    const upload = useInFlightToastStore.getState().uploads.actions?.getUpload(cdromUploadKey);
    expect(cancelUpload).toHaveBeenCalledTimes(1);
    expect(upload?.status).toBe(UPLOAD_PROGRESS_STATUS.CANCELED);
    expect(upload?.contextLinks).toEqual([]);
    expect(upload?.omittedLinkUrls).toEqual(expect.arrayContaining([storageUrl]));
  });

  it('should leave a same-key retry untouched when the original abort finishes after replacement', async () => {
    const cdromUploadKey = getVmCdromUploadKey(CLUSTER, NAMESPACE, VM_NAME, CDROM_NAME);
    const storageUrl = getVmStorageUrlForIdentity(CLUSTER, NAMESPACE, VM_NAME);
    let resolveCancel: () => void = () => undefined;
    const cancelUpload = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveCancel = resolve;
        }),
    );

    useInFlightToastStore.getState().uploads.actions?.startUpload(cdromUploadKey, {
      cancelUpload,
      contextLinks: [{ label: 'View test-vm storage', url: storageUrl }],
      fileName: FILE_IMAGE_ISO,
    });

    const cancelPromise = useInFlightToastStore
      .getState()
      .uploads.actions?.cancelUploadsForVm(CLUSTER, NAMESPACE, VM_NAME);

    useInFlightToastStore.getState().uploads.actions?.startUpload(cdromUploadKey, {
      contextLinks: [{ label: 'View test-vm storage', url: storageUrl }],
      fileName: 'retry.iso',
    });

    resolveCancel();
    await cancelPromise;

    const upload = useInFlightToastStore.getState().uploads.actions?.getUpload(cdromUploadKey);
    expect(upload?.fileName).toBe('retry.iso');
    expect(upload?.generation).toBe(2);
    expect(upload?.status).toBe(UPLOAD_PROGRESS_STATUS.UPLOADING);
    expect(upload?.contextLinks).toEqual([{ label: 'View test-vm storage', url: storageUrl }]);
  });
};
