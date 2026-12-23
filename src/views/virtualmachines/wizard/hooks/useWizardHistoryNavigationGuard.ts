import { type MutableRefObject, useEffect, useRef } from 'react';
import { type NavigateFunction } from 'react-router';

import { isVMWizardURL } from '@multicluster/urls';

import {
  createHistoryStateInterceptor,
  restoreHistoryMethodIfOwned,
} from './utils/historyInterceptor';
import { navigateExitFromWizard } from './utils/navigateExitFromWizard';

type WizardHistoryNavigationGuardOptions = {
  exitToVMListAfterSentinelPop: () => void;
  isBlocked: boolean;
  isBlockedRef: MutableRefObject<boolean>;
  isPendingRef: MutableRefObject<boolean>;
  navigate: NavigateFunction;
  openExitModal: (onConfirm: () => void) => boolean;
  releaseNavigation: () => void;
  replaceExitToVMList: () => void;
  shouldConfirmExit: boolean;
  wizardExitURL: string;
};

const useWizardHistoryNavigationGuard = ({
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
}: WizardHistoryNavigationGuardOptions): void => {
  const shouldConfirmExitRef = useRef(shouldConfirmExit);
  const navigateRef = useRef(navigate);
  const openExitModalRef = useRef(openExitModal);
  const exitToVMListAfterSentinelPopRef = useRef(exitToVMListAfterSentinelPop);
  const replaceExitToVMListRef = useRef(replaceExitToVMList);
  const wizardExitURLRef = useRef(wizardExitURL);

  useEffect(() => {
    shouldConfirmExitRef.current = shouldConfirmExit;
  }, [shouldConfirmExit]);

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    openExitModalRef.current = openExitModal;
  }, [openExitModal]);

  useEffect(() => {
    exitToVMListAfterSentinelPopRef.current = exitToVMListAfterSentinelPop;
  }, [exitToVMListAfterSentinelPop]);

  useEffect(() => {
    replaceExitToVMListRef.current = replaceExitToVMList;
  }, [replaceExitToVMList]);

  useEffect(() => {
    wizardExitURLRef.current = wizardExitURL;
  }, [wizardExitURL]);

  useEffect((): (() => void) | void => {
    if (!isBlocked) return;

    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    const shouldAllowHistoryWrite = (intendedPath: string): boolean => {
      if (isVMWizardURL(intendedPath)) return true;
      if (!isBlockedRef.current) return true;
      if (intendedPath === wizardExitURLRef.current) return false;
      return !shouldConfirmExitRef.current;
    };

    const blockHistoryWrite = (intendedPath: string): void => {
      if (isPendingRef.current) return;

      const exit =
        intendedPath === wizardExitURLRef.current
          ? exitToVMListAfterSentinelPopRef.current
          : (): void => navigateExitFromWizard(navigateRef.current, intendedPath);

      if (!shouldConfirmExitRef.current) {
        releaseNavigation();
        exit();
        return;
      }

      isPendingRef.current = true;
      const opened = openExitModalRef.current(exit);
      if (!opened) {
        isPendingRef.current = false;
      }
    };

    const interceptPushState = createHistoryStateInterceptor(
      originalPushState,
      shouldAllowHistoryWrite,
      (intendedPath) => blockHistoryWrite(intendedPath),
    );
    const interceptReplaceState = createHistoryStateInterceptor(
      originalReplaceState,
      shouldAllowHistoryWrite,
      (intendedPath) => blockHistoryWrite(intendedPath),
    );

    window.history.pushState = interceptPushState;
    window.history.replaceState = interceptReplaceState;

    const pushSentinel = (): void => {
      originalPushState.call(window.history, window.history.state, '', window.location.href);
    };

    pushSentinel();

    const handlePopstate = (event: PopStateEvent): void => {
      if (!isBlockedRef.current) return;

      if (!shouldConfirmExitRef.current) {
        event.stopImmediatePropagation();
        releaseNavigation();
        replaceExitToVMListRef.current();
        return;
      }

      pushSentinel();
      event.stopImmediatePropagation();

      if (isPendingRef.current) return;

      isPendingRef.current = true;
      const opened = openExitModalRef.current(exitToVMListAfterSentinelPopRef.current);
      if (!opened) {
        isPendingRef.current = false;
      }
    };

    window.addEventListener('popstate', handlePopstate, { capture: true });

    return (): void => {
      restoreHistoryMethodIfOwned('pushState', interceptPushState, originalPushState);
      restoreHistoryMethodIfOwned('replaceState', interceptReplaceState, originalReplaceState);
      window.removeEventListener('popstate', handlePopstate, { capture: true });
    };
  }, [isBlocked, isBlockedRef, isPendingRef, releaseNavigation]);
};

export default useWizardHistoryNavigationGuard;
