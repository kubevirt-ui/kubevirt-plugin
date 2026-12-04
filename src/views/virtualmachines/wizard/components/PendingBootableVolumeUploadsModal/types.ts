import { type ProgressToastState } from '@kubevirt-utils/hooks/useInFlightToast/shared/types/types';

export type PendingBootableVolumeUploadsConfig = {
  onCancelUploads: () => Promise<void>;
  onKeepUploads: () => void;
  uploadKeys: string[];
};

export type PendingBootableVolumeUploadsModalProps = PendingBootableVolumeUploadsConfig & {
  isOpen: boolean;
  onContinue: () => void;
};

export type BootableVolumeUploadEntry = {
  upload: ProgressToastState;
  uploadKey: string;
};
