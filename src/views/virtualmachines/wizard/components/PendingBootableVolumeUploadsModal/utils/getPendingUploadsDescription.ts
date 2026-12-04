import { type TFunction } from 'i18next';

export const getPendingUploadsDescription = (t: TFunction, isWizardExit: boolean): string =>
  isWizardExit
    ? t(
        'The following bootable volume uploads were started from this wizard and are still in progress. If you exit, you can cancel them or keep them running.',
      )
    : t(
        'The following bootable volume uploads were started from this wizard but were not selected for this VirtualMachine. You can cancel them or keep them running.',
      );
