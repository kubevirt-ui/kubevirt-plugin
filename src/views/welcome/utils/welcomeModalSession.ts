import { getSessionStorageItem, setSessionStorageItem } from '@kubevirt-utils/utils/sessionStorage';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';

const WELCOME_MODAL_SESSION_KEY = 'kubevirt.welcomeModal.shown';

export const wasWelcomeModalShownThisSession = (): boolean =>
  getSessionStorageItem(WELCOME_MODAL_SESSION_KEY) === 'true';

export const markWelcomeModalShownThisSession = (): void => {
  setSessionStorageItem(WELCOME_MODAL_SESSION_KEY, 'true');
};

export const clearWelcomeModalSession = (): void => {
  try {
    sessionStorage.removeItem(WELCOME_MODAL_SESSION_KEY);
  } catch (error) {
    kubevirtConsole.warn('Failed to clear welcome modal session', error);
  }
};
