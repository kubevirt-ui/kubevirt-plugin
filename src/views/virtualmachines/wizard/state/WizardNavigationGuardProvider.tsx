import { type FC, type PropsWithChildren, useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { useVMWizardForm } from '../form/VMWizardFormProvider';
import useWizardBeforeUnload from '../hooks/useWizardBeforeUnload';
import useWizardExitURL from '../hooks/useWizardExitURL';
import useWizardHistoryNavigationGuard from '../hooks/useWizardHistoryNavigationGuard';
import useWizardNavigationConfirmation from '../hooks/useWizardNavigationConfirmation';
import {
  navigateExitFromWizard,
  navigateReplaceExitFromWizard,
} from '../hooks/utils/navigateExitFromWizard';
import {
  WizardNavigationGuardContext,
  type WizardNavigationGuardContextValue,
} from './useWizardNavigationGuard';

/**
 * Guards unsaved wizard changes (`isDirty`) without `useBlocker` (unsupported by `<BrowserRouter>`).
 * - Intercepts external `pushState`/`replaceState` calls to show an exit modal.
 * - Traps back/forward (POP) with a same-URL sentinel; confirmed exit returns to the opening URL when known.
 * - Leaves safely via `completeWizardAndNavigate`, which releases the guard before navigating.
 */

const WizardNavigationGuardProvider: FC<PropsWithChildren> = ({ children }) => {
  const {
    formState: { isDirty },
  } = useVMWizardForm();
  const navigate = useNavigate();
  const { confirmWizardCompletion, hasActiveBootableVolumeUploads, openWizardExitConfirmation } =
    useWizardNavigationConfirmation();
  const shouldConfirmExit = isDirty || hasActiveBootableVolumeUploads;

  const isBlockedRef = useRef(true);
  const [isBlocked, setIsBlocked] = useState(true);
  const isPendingRef = useRef(false);

  const { isHistoryEntry: isWizardExitHistoryEntry, url: wizardExitURL } = useWizardExitURL();

  useWizardBeforeUnload(isBlocked && shouldConfirmExit);

  const releaseNavigation = useCallback((): void => {
    isBlockedRef.current = false;
    setIsBlocked(false);
  }, []);

  const blockWizardNavigation = useCallback((): void => {
    isBlockedRef.current = true;
    setIsBlocked(true);
  }, []);

  const finishNavigation = useCallback(
    (onConfirm: () => void): void => {
      isPendingRef.current = false;
      releaseNavigation();
      onConfirm();
    },
    [releaseNavigation],
  );

  const completeWizardAndNavigate = useCallback(
    (destinationUrl: string): void => {
      isPendingRef.current = true;
      confirmWizardCompletion(() => {
        finishNavigation(() => navigateExitFromWizard(navigate, destinationUrl));
      });
    },
    [confirmWizardCompletion, finishNavigation, navigate],
  );

  const replaceExitToVMList = useCallback((): void => {
    if (isWizardExitHistoryEntry) {
      window.history.go(-1);
      return;
    }
    navigateReplaceExitFromWizard(navigate, wizardExitURL);
  }, [isWizardExitHistoryEntry, navigate, wizardExitURL]);

  const exitToVMListAfterSentinelPop = useCallback((): void => {
    if (isWizardExitHistoryEntry) {
      window.history.go(-2);
      return;
    }
    navigateExitFromWizard(navigate, wizardExitURL);
  }, [isWizardExitHistoryEntry, navigate, wizardExitURL]);

  const openExitModal = useCallback(
    (onConfirm: () => void): boolean => {
      const handleContinueCreating = (): void => {
        isPendingRef.current = false;
      };

      return openWizardExitConfirmation(handleContinueCreating, () => finishNavigation(onConfirm));
    },
    [finishNavigation, openWizardExitConfirmation],
  );

  useWizardHistoryNavigationGuard({
    exitToVMListAfterSentinelPop,
    isBlocked,
    isBlockedRef,
    isPendingRef,
    navigate,
    openExitModal,
    releaseNavigation,
    replaceExitToVMList,
    shouldConfirmExit,
    wizardExitURL,
  });

  const value = useMemo<WizardNavigationGuardContextValue>(
    () => ({ blockWizardNavigation, completeWizardAndNavigate }),
    [blockWizardNavigation, completeWizardAndNavigate],
  );

  return (
    <WizardNavigationGuardContext.Provider value={value}>
      {children}
    </WizardNavigationGuardContext.Provider>
  );
};

export default WizardNavigationGuardProvider;
