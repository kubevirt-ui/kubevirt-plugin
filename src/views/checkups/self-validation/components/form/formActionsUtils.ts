import type { TFunction } from 'i18next';

import { type IoK8sApiBatchV1Job } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';

import type { CreateSelfValidationCheckupOptions } from '../../utils/selfValidationJob/createJob';
import { type ActionState, getRunModeState } from '../actions/CheckupsSelfValidationActionsUtils';
import {
  type BuildCreateSelfValidationOptionsArgs,
  type InvalidWinImageDownloadUrlErrorArgs,
  type SelfValidationFormValidityArgs,
  type SelfValidationSubmitDisabledArgs,
  type WinImageDownloadUrlForSubmitArgs,
} from './formActionsTypes';
import {
  getWinImageDownloadUrlMessages,
  isValidWinImageDownloadUrl,
  shouldAcceptWindowsEula,
} from './utils';

export const getFormSubmitActionState = (
  isCreateSelfValidationPermitted: boolean,
  runningSelfValidationJobs: IoK8sApiBatchV1Job[] | undefined,
): ActionState => getRunModeState(isCreateSelfValidationPermitted, runningSelfValidationJobs ?? []);

export const hasRunningSelfValidationCheckup = (actionState: ActionState | undefined): boolean =>
  Boolean(actionState?.showWarning && !actionState?.isEnabled);

export const shouldShowRunningCheckupTooltip = (
  hasRunningCheckup: boolean,
  actionState: ActionState | undefined,
): boolean => Boolean(hasRunningCheckup && actionState?.showWarning && actionState?.configMapInfo);

export const isSelfValidationFormValid = ({
  checkupImage,
  name,
  selectedTestSuites,
}: SelfValidationFormValidityArgs): boolean =>
  Boolean(name && checkupImage && !isEmpty(selectedTestSuites));

export const isSelfValidationSubmitDisabled = ({
  eulaPendingConfirmation,
  hasRunningCheckup,
  isActionEnabled,
  isFormValid,
  isSubmitting,
}: SelfValidationSubmitDisabledArgs): boolean =>
  isSubmitting || !isFormValid || hasRunningCheckup || !isActionEnabled || eulaPendingConfirmation;

export const getInvalidWinImageDownloadUrlError = (
  t: TFunction,
  {
    isDisconnectedEnvironment,
    windowsServerTesting,
    winImageDownloadUrl,
  }: InvalidWinImageDownloadUrlErrorArgs,
): string | null => {
  const trimmedUrl = winImageDownloadUrl?.trim();
  if (!windowsServerTesting || !trimmedUrl || isValidWinImageDownloadUrl(trimmedUrl)) {
    return null;
  }

  return getWinImageDownloadUrlMessages(t, isDisconnectedEnvironment).error;
};

export const getWinImageDownloadUrlForSubmit = ({
  windowsServerTesting,
  winImageDownloadUrl,
}: WinImageDownloadUrlForSubmitArgs): string | undefined => {
  const trimmedUrl = winImageDownloadUrl?.trim();
  if (!windowsServerTesting || !trimmedUrl) {
    return undefined;
  }

  return trimmedUrl;
};

export const buildCreateSelfValidationOptions = ({
  isDisconnectedEnvironment,
  windowsServerTesting,
  winImageDownloadUrl,
  ...rest
}: BuildCreateSelfValidationOptionsArgs): CreateSelfValidationCheckupOptions => ({
  ...rest,
  acceptWindowsEula: shouldAcceptWindowsEula(windowsServerTesting, isDisconnectedEnvironment),
  winImageDownloadUrl: getWinImageDownloadUrlForSubmit({
    windowsServerTesting,
    winImageDownloadUrl,
  }),
});
