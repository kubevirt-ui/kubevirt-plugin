import { useCallback, useEffect, useState } from 'react';

import { TEST_SUITE_TIER2 } from '../../utils/checkupConfigConstants';

type UseWindowsValidationFormStateReturn = {
  isDisconnectedEnvironment: boolean;
  isEulaConfirmed: boolean;
  isTier2Selected: boolean;
  setIsDisconnectedEnvironment: (checked: boolean) => void;
  setIsEulaConfirmed: (checked: boolean) => void;
  setWindowsServerTesting: (checked: boolean) => void;
  setWinImageDownloadUrl: (url: string) => void;
  windowsServerTesting: boolean;
  winImageDownloadUrl: string;
};

const useWindowsValidationFormState = (
  selectedTestSuites: string[],
): UseWindowsValidationFormStateReturn => {
  const [windowsServerTesting, setWindowsServerTesting] = useState<boolean>(false);
  const [isDisconnectedEnvironment, setIsDisconnectedEnvironment] = useState<boolean>(false);
  const [isEulaConfirmed, setIsEulaConfirmed] = useState<boolean>(false);
  const [winImageDownloadUrl, setWinImageDownloadUrl] = useState<string>('');

  const isTier2Selected = selectedTestSuites.includes(TEST_SUITE_TIER2);

  const updateIsDisconnectedEnvironment = useCallback((checked: boolean) => {
    setIsDisconnectedEnvironment(checked);
    if (checked) {
      setIsEulaConfirmed(false);
    }
  }, []);

  const updateWindowsServerTesting = useCallback((checked: boolean) => {
    setWindowsServerTesting(checked);
    if (!checked) {
      setIsDisconnectedEnvironment(false);
      setIsEulaConfirmed(false);
      setWinImageDownloadUrl('');
    }
  }, []);

  useEffect(() => {
    if (!isTier2Selected && windowsServerTesting) {
      updateWindowsServerTesting(false);
    }
  }, [isTier2Selected, windowsServerTesting, updateWindowsServerTesting]);

  return {
    isDisconnectedEnvironment,
    isEulaConfirmed,
    isTier2Selected,
    setIsDisconnectedEnvironment: updateIsDisconnectedEnvironment,
    setIsEulaConfirmed,
    setWindowsServerTesting: updateWindowsServerTesting,
    setWinImageDownloadUrl,
    windowsServerTesting,
    winImageDownloadUrl,
  };
};

export default useWindowsValidationFormState;
