import { type MutableRefObject, useEffect } from 'react';
import { type NavigateFunction } from 'react-router';

import { useLatestRef } from '@kubevirt-utils/hooks/useLatestRef';

import {
  createHistoryStateInterceptor,
  restoreHistoryMethodIfOwned,
} from '../utils/historyInterceptor';
import { navigateExitFromWizard } from '../utils/navigateExitFromWizard';
import { isWizardExitDestination } from './utils/isWizardExitDestination';
import { shouldAllowWizardHistoryWrite } from './utils/shouldAllowWizardHistoryWrite';

type ExitWizard = () => void;

type WizardHistoryNavigationGuardOptions = {
  exitWizardAfterSentinelPop: ExitWizard;
  exitWizardFromSentinel: ExitWizard;
  isExitPendingRef: MutableRefObject<boolean>;
  isGuardActive: boolean;
  isGuardActiveRef: MutableRefObject<boolean>;
  navigate: NavigateFunction;
  openExitConfirmation: (onConfirm: ExitWizard) => boolean;
  releaseNavigationGuard: () => void;
  shouldConfirmExit: boolean;
  wizardExitURL: string;
};

const useWizardHistoryNavigationGuard = ({
  exitWizardAfterSentinelPop,
  exitWizardFromSentinel,
  isExitPendingRef,
  isGuardActive,
  isGuardActiveRef,
  navigate,
  openExitConfirmation,
  releaseNavigationGuard,
  shouldConfirmExit,
  wizardExitURL,
}: WizardHistoryNavigationGuardOptions): void => {
  // Keep the interception effect installed while still reading the latest render values.
  // Reinstalling it on every change would push another sentinel history entry.
  const exitWizardAfterSentinelPopRef = useLatestRef(exitWizardAfterSentinelPop);
  const exitWizardFromSentinelRef = useLatestRef(exitWizardFromSentinel);
  const navigateRef = useLatestRef(navigate);
  const openExitConfirmationRef = useLatestRef(openExitConfirmation);
  const shouldConfirmExitRef = useLatestRef(shouldConfirmExit);
  const wizardExitURLRef = useLatestRef(wizardExitURL);

  useEffect((): (() => void) | void => {
    if (!isGuardActive) return;

    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    const requestExitConfirmation = (exitAction: ExitWizard): void => {
      if (isExitPendingRef.current) return;

      isExitPendingRef.current = true;
      if (!openExitConfirmationRef.current(exitAction)) {
        isExitPendingRef.current = false;
      }
    };

    const shouldAllowHistoryWrite = (destinationPath: string): boolean =>
      shouldAllowWizardHistoryWrite({
        destinationPath,
        isGuardActive: isGuardActiveRef.current,
        requiresExitConfirmation: shouldConfirmExitRef.current,
        wizardExitURL: wizardExitURLRef.current,
      });

    const handleBlockedHistoryWrite = (destinationPath: string): void => {
      if (isExitPendingRef.current) return;

      const usesConfiguredWizardExit = isWizardExitDestination(
        destinationPath,
        wizardExitURLRef.current,
      );
      const exitAction = usesConfiguredWizardExit
        ? exitWizardFromSentinelRef.current
        : (): void => navigateExitFromWizard(navigateRef.current, destinationPath);
      const requiresExitConfirmation = shouldConfirmExitRef.current;

      if (!requiresExitConfirmation) {
        releaseNavigationGuard();
        exitAction();
        return;
      }

      requestExitConfirmation(exitAction);
    };

    const guardedPushState = createHistoryStateInterceptor(
      originalPushState,
      shouldAllowHistoryWrite,
      handleBlockedHistoryWrite,
    );
    const guardedReplaceState = createHistoryStateInterceptor(
      originalReplaceState,
      shouldAllowHistoryWrite,
      handleBlockedHistoryWrite,
    );

    window.history.pushState = guardedPushState;
    window.history.replaceState = guardedReplaceState;

    const pushHistorySentinel = (): void => {
      originalPushState.call(window.history, window.history.state, '', window.location.href);
    };

    pushHistorySentinel();

    const handlePopState = (event: PopStateEvent): void => {
      const isGuardReleased = !isGuardActiveRef.current;
      const requiresExitConfirmation = shouldConfirmExitRef.current;

      if (isGuardReleased) return;

      if (!requiresExitConfirmation) {
        event.stopImmediatePropagation();
        releaseNavigationGuard();
        exitWizardAfterSentinelPopRef.current();
        return;
      }

      pushHistorySentinel();
      event.stopImmediatePropagation();

      requestExitConfirmation(exitWizardFromSentinelRef.current);
    };

    window.addEventListener('popstate', handlePopState, { capture: true });

    return (): void => {
      restoreHistoryMethodIfOwned('pushState', guardedPushState, originalPushState);
      restoreHistoryMethodIfOwned('replaceState', guardedReplaceState, originalReplaceState);
      window.removeEventListener('popstate', handlePopState, { capture: true });
    };
  }, [
    exitWizardAfterSentinelPopRef,
    exitWizardFromSentinelRef,
    isExitPendingRef,
    isGuardActive,
    isGuardActiveRef,
    navigateRef,
    openExitConfirmationRef,
    releaseNavigationGuard,
    shouldConfirmExitRef,
    wizardExitURLRef,
  ]);
};

export default useWizardHistoryNavigationGuard;
