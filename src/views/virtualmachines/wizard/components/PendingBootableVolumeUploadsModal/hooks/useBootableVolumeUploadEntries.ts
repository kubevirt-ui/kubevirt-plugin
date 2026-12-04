import { useMemo } from 'react';

import { UPLOAD_PROGRESS_STATUS } from '@kubevirt-utils/hooks/useInFlightToast/constants';
import { useInFlightToastStore } from '@kubevirt-utils/hooks/useInFlightToast/inFlightToastStore';

import { type BootableVolumeUploadEntry } from '../types';

export const useBootableVolumeUploadEntries = (
  uploadKeys: string[],
): { pendingUploadCount: number; uploads: BootableVolumeUploadEntry[] } => {
  const uploadsData = useInFlightToastStore((state) => state.uploads.data);
  const uploads = useMemo<BootableVolumeUploadEntry[]>(
    () =>
      uploadKeys.flatMap((uploadKey) => {
        const upload = uploadsData[uploadKey]?.progressToastState;
        return upload ? [{ upload, uploadKey }] : [];
      }),
    [uploadKeys, uploadsData],
  );
  const pendingUploadCount = uploads.filter(
    ({ upload }) => upload.status === UPLOAD_PROGRESS_STATUS.UPLOADING,
  ).length;

  return { pendingUploadCount, uploads };
};
