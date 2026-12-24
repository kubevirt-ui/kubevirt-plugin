import { getSessionStorageItem, setSessionStorageItem } from '@kubevirt-utils/utils/sessionStorage';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';

const WELCOME_MODAL_SESSION_KEY = 'kubevirt.welcomeModal.shown';

let shownThisPageLoad = false;

export const wasWelcomeModalShownThisSession = (): boolean =>
  shownThisPageLoad || getSessionStorageItem(WELCOME_MODAL_SESSION_KEY) === 'true';

export const markWelcomeModalShownThisSession = (): void => {
  shownThisPageLoad = true;
  setSessionStorageItem(WELCOME_MODAL_SESSION_KEY, 'true');
};

export const clearWelcomeModalSession = (): void => {
  shownThisPageLoad = false;

  try {
    sessionStorage.removeItem(WELCOME_MODAL_SESSION_KEY);
  } catch (error) {
    kubevirtConsole.warn('Failed to clear welcome modal session', error);
  }
};
