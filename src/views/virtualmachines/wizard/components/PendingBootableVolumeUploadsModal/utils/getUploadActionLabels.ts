import { type TFunction } from 'i18next';

export const getUploadActionLabels = (
  t: TFunction,
  isWizardExit: boolean,
  uploadCount: number,
): { cancelLabel: string; keepLabel: string } => {
  if (isWizardExit) {
    return {
      cancelLabel: t('Exit and cancel upload', {
        count: uploadCount,
        defaultValue_one: 'Exit and cancel upload',
        defaultValue_other: 'Exit and cancel uploads',
      }),
      keepLabel: t('Exit and keep upload', {
        count: uploadCount,
        defaultValue_one: 'Exit and keep upload',
        defaultValue_other: 'Exit and keep uploads',
      }),
    };
  }

  return {
    cancelLabel: t('Cancel upload', {
      count: uploadCount,
      defaultValue_one: 'Cancel upload',
      defaultValue_other: 'Cancel uploads',
    }),
    keepLabel: t('Keep upload', {
      count: uploadCount,
      defaultValue_one: 'Keep upload',
      defaultValue_other: 'Keep uploads',
    }),
  };
};
