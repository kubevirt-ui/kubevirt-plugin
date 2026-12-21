import { useMemo } from 'react';
import { useLocation } from 'react-router';

import { isVMWizardURL } from '@multicluster/urls';

import useWizardVMListURL from './useWizardVMListURL';

export type VMWizardLocationState = {
  cluster?: string;
  namespace?: string;
  returnTo?: string;
};

export type WizardExitTarget = {
  isHistoryEntry: boolean;
  url: string;
};

const pathnameFromReturnTo = (returnTo: string): string => returnTo.split(/[?#]/)[0] ?? returnTo;

/** Exit target for Back/Cancel: keep the page that opened the wizard, including its query string. */
const useWizardExitURL = (): WizardExitTarget => {
  const location = useLocation();
  const vmListURL = useWizardVMListURL();

  return useMemo(() => {
    const returnTo = (location.state as VMWizardLocationState | null)?.returnTo;
    if (returnTo && !isVMWizardURL(pathnameFromReturnTo(returnTo))) {
      return { isHistoryEntry: true, url: returnTo };
    }
    return { isHistoryEntry: false, url: vmListURL };
  }, [location.state, vmListURL]);
};

export default useWizardExitURL;
