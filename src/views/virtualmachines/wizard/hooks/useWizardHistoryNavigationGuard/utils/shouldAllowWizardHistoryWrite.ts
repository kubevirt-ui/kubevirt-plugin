import { isVMWizardURL } from '@multicluster/urls';

import { isWizardExitDestination } from './isWizardExitDestination';

type ShouldAllowWizardHistoryWriteArgs = {
  destinationPath: string;
  isGuardActive: boolean;
  requiresExitConfirmation: boolean;
  wizardExitURL: string;
};

export const shouldAllowWizardHistoryWrite = ({
  destinationPath,
  isGuardActive,
  requiresExitConfirmation,
  wizardExitURL,
}: ShouldAllowWizardHistoryWriteArgs): boolean => {
  const isInternalWizardNavigation = isVMWizardURL(destinationPath);
  const isGuardReleased = !isGuardActive;

  if (isInternalWizardNavigation || isGuardReleased) return true;
  if (isWizardExitDestination(destinationPath, wizardExitURL)) return false;
  return !requiresExitConfirmation;
};
