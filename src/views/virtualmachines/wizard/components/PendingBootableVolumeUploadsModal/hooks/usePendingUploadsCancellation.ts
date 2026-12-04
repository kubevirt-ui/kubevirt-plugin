import { useCallback, useState } from 'react';

export const usePendingUploadsCancellation = ({
  onCancelComplete,
  onCancelUploads,
  pendingUploadCount,
}: {
  onCancelComplete: () => void;
  onCancelUploads: () => Promise<void>;
  pendingUploadCount: number;
}): {
  cancelUploads: () => Promise<void>;
  displayedPendingUploadCount: number;
  isCanceling: boolean;
} => {
  const [cancelingUploadCount, setCancelingUploadCount] = useState<number>();
  const cancelUploads = useCallback(async (): Promise<void> => {
    setCancelingUploadCount(pendingUploadCount);

    try {
      await onCancelUploads();
    } finally {
      setCancelingUploadCount(undefined);
    }

    onCancelComplete();
  }, [onCancelComplete, onCancelUploads, pendingUploadCount]);

  return {
    cancelUploads,
    displayedPendingUploadCount: cancelingUploadCount ?? pendingUploadCount,
    isCanceling: cancelingUploadCount !== undefined,
  };
};
