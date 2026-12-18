import type { ReactNode } from 'react';

import type { CreateSelfValidationCheckupOptions } from '../../utils/selfValidationJob/createJob';
import { type ActionState } from '../actions/CheckupsSelfValidationActionsUtils';

export type UseCheckupsSelfValidationFormSubmitReturn = {
  error: ReactNode;
  eulaPendingConfirmation: boolean;
  executeRun: () => Promise<void>;
  isSubmitDisabled: boolean;
  isSubmitting: boolean;
  selfValidationActionState: ActionState;
  showRunningCheckupTooltip: boolean;
  showTooltip: boolean;
};

export type SelfValidationFormValidityArgs = {
  checkupImage: string;
  name: string;
  selectedTestSuites: string[];
};

export type SelfValidationSubmitDisabledArgs = {
  eulaPendingConfirmation: boolean;
  hasRunningCheckup: boolean;
  isActionEnabled: boolean | undefined;
  isFormValid: boolean;
  isSubmitting: boolean;
};

export type WinImageDownloadUrlForSubmitArgs = {
  windowsServerTesting: boolean;
  winImageDownloadUrl?: string;
};

export type InvalidWinImageDownloadUrlErrorArgs = {
  isDisconnectedEnvironment: boolean;
  windowsServerTesting: boolean;
  winImageDownloadUrl?: string;
};

export type BuildCreateSelfValidationOptionsArgs = Omit<
  CreateSelfValidationCheckupOptions,
  'acceptWindowsEula' | 'winImageDownloadUrl'
> & {
  isDisconnectedEnvironment: boolean;
  windowsServerTesting: boolean;
  winImageDownloadUrl?: string;
};
