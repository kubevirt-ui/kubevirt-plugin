import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import { default as useKubevirtToast } from '@kubevirt-utils/hooks/useKubevirtToast/useKubevirtToast';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getSelfValidationCheckupURL } from '@kubevirt-utils/resources/checkups/urls';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import useClusterParam from '@multicluster/hooks/useClusterParam';

import { createSelfValidationCheckup } from '../../utils/selfValidationJob/createJob';
import { useAllRunningSelfValidationJobs } from '../hooks/useAllRunningSelfValidationJobs';
import useCheckupsSelfValidationPermissions from '../hooks/useCheckupsSelfValidationPermissions';
import { type UseCheckupsSelfValidationFormSubmitReturn } from './formActionsTypes';
import {
  buildCreateSelfValidationOptions,
  getFormSubmitActionState,
  getInvalidWinImageDownloadUrlError,
  hasRunningSelfValidationCheckup,
  isSelfValidationFormValid,
  isSelfValidationSubmitDisabled,
  shouldShowRunningCheckupTooltip,
} from './formActionsUtils';
import { type CheckupsSelfValidationFormActionsProps } from './types';
import { isEulaPendingConfirmation } from './utils';

const useCheckupsSelfValidationFormSubmit = ({
  checkupImage,
  isDisconnectedEnvironment,
  isDryRun,
  isEulaConfirmed,
  name,
  pvcSize,
  selectedTestSuites,
  storageCapabilities,
  storageClass,
  testSkips,
  windowsServerTesting,
  winImageDownloadUrl,
}: CheckupsSelfValidationFormActionsProps): UseCheckupsSelfValidationFormSubmitReturn => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();
  const namespace = useActiveNamespace();
  const { addWarningToast } = useKubevirtToast();
  const cluster = useClusterParam();

  const [error, setError] = useState<UseCheckupsSelfValidationFormSubmitReturn['error']>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const { isPermitted: isCreateSelfValidationPermitted } = useCheckupsSelfValidationPermissions();
  const [runningSelfValidationJobs] = useAllRunningSelfValidationJobs();

  const selfValidationActionState = useMemo(
    () => getFormSubmitActionState(isCreateSelfValidationPermitted, runningSelfValidationJobs),
    [isCreateSelfValidationPermitted, runningSelfValidationJobs],
  );

  const hasRunningCheckup = hasRunningSelfValidationCheckup(selfValidationActionState);
  const eulaPendingConfirmation = isEulaPendingConfirmation(
    windowsServerTesting,
    isDisconnectedEnvironment,
    isEulaConfirmed,
  );
  const isFormValid = isSelfValidationFormValid({ checkupImage, name, selectedTestSuites });
  const isSubmitDisabled = isSelfValidationSubmitDisabled({
    eulaPendingConfirmation,
    hasRunningCheckup,
    isActionEnabled: selfValidationActionState?.isEnabled,
    isFormValid,
    isSubmitting,
  });

  const showRunningCheckupTooltip = shouldShowRunningCheckupTooltip(
    hasRunningCheckup,
    selfValidationActionState,
  );
  const showTooltip = eulaPendingConfirmation || showRunningCheckupTooltip;

  const executeRun = async (): Promise<void> => {
    if (isSubmittingRef.current) {
      return;
    }

    if (eulaPendingConfirmation) {
      return;
    }

    const urlError = getInvalidWinImageDownloadUrlError(t, {
      isDisconnectedEnvironment,
      windowsServerTesting,
      winImageDownloadUrl,
    });
    if (urlError) {
      setError(urlError);
      return;
    }

    isSubmittingRef.current = true;
    setError(null);
    setIsSubmitting(true);
    try {
      await createSelfValidationCheckup(
        buildCreateSelfValidationOptions({
          checkupImage,
          cluster,
          isDisconnectedEnvironment,
          isDryRun,
          name,
          namespace,
          onWarning: () =>
            addWarningToast({ persistInDrawer: false, title: t('PVC may need manual cleanup') }),
          pvcSize,
          selectedTestSuites,
          storageCapabilities,
          storageClass,
          testSkips,
          windowsServerTesting,
          winImageDownloadUrl,
        }),
      );
      navigate(getSelfValidationCheckupURL(name, namespace, cluster));
    } catch (e) {
      kubevirtConsole.error(e);
      setError(e?.message);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    error,
    eulaPendingConfirmation,
    executeRun,
    isSubmitDisabled,
    isSubmitting,
    selfValidationActionState,
    showRunningCheckupTooltip,
    showTooltip,
  };
};

export default useCheckupsSelfValidationFormSubmit;
