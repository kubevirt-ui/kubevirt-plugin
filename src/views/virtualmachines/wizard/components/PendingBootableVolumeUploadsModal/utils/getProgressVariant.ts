import { UPLOAD_PROGRESS_STATUS } from '@kubevirt-utils/hooks/useInFlightToast/constants';
import { type ProgressToastState } from '@kubevirt-utils/hooks/useInFlightToast/shared/types/types';
import { ProgressVariant } from '@patternfly/react-core';

export const getProgressVariant = (upload: ProgressToastState): ProgressVariant | undefined => {
  switch (upload.status) {
    case UPLOAD_PROGRESS_STATUS.SUCCESS:
      return ProgressVariant.success;
    case UPLOAD_PROGRESS_STATUS.ERROR:
      return ProgressVariant.danger;
    case UPLOAD_PROGRESS_STATUS.CANCELED:
      return ProgressVariant.warning;
    default:
      return undefined;
  }
};
