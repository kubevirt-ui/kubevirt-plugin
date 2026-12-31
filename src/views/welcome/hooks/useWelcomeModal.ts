import { type ChangeEvent, useEffect, useRef, useState } from 'react';

import {
  dismissOnboardingPopoverByWelcomeModalSignal,
  runningTourSignal,
} from '@kubevirt-utils/components/GuidedTour/utils/guidedTourSignals';
import useKubevirtUserSettings from '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettings';
import { USER_SETTINGS_KEYS } from '@kubevirt-utils/hooks/useKubevirtUserSettings/utils/const';
import { type QuickStartUserSettings } from '@kubevirt-utils/hooks/useKubevirtUserSettings/utils/userSettingsInitialState';
import { useSignals } from '@preact/signals-react/runtime';

import {
  markWelcomeModalShownThisSession,
  wasWelcomeModalShownThisSession,
} from '../utils/welcomeModalSession';

type UseWelcomeModalReturn = {
  isOpen: boolean;
  onClose: () => void;
  onDontShowAgainCheckboxChange: (event: ChangeEvent<HTMLInputElement>) => void;
  quickStarts: QuickStartUserSettings | undefined;
};

const useWelcomeModal = (): UseWelcomeModalReturn => {
  useSignals();
  const [quickStarts, setQuickStarts, loaded] = useKubevirtUserSettings(
    USER_SETTINGS_KEYS.quickStart,
  );
  const [isOpen, setIsOpen] = useState(false);
  const isModalOpenedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!loaded || isModalOpenedRef.current) {
      return;
    }

    const shownThisSession = wasWelcomeModalShownThisSession();
    const shouldOpenModal =
      !runningTourSignal.value && !quickStarts?.dontShowWelcomeModal && !shownThisSession;

    if (shouldOpenModal) {
      markWelcomeModalShownThisSession();
    }

    isModalOpenedRef.current = shouldOpenModal || shownThisSession;
    dismissOnboardingPopoverByWelcomeModalSignal.value = shouldOpenModal;
    setIsOpen(shouldOpenModal);
  }, [loaded, quickStarts?.dontShowWelcomeModal]);

  const onClose = (): void => {
    setIsOpen(false);
    dismissOnboardingPopoverByWelcomeModalSignal.value = Boolean(quickStarts?.dontShowWelcomeModal);
  };

  const onDontShowAgainCheckboxChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setQuickStarts({
      ...quickStarts,
      dontShowWelcomeModal: event.target.checked,
    });
  };

  return {
    isOpen,
    onClose,
    onDontShowAgainCheckboxChange,
    quickStarts,
  };
};

export default useWelcomeModal;
