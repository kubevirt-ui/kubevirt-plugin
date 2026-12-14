import { type NavigateFunction } from 'react-router';

/** Replaces the current wizard history entry (sentinel already popped) with `destination`. */
export const navigateReplaceExitFromWizard = (
  navigate: NavigateFunction,
  destination: string,
): void => {
  navigate(destination, { replace: true });
};

/**
 * Leaves the wizard when the sentinel trap is still the top history entry.
 * Pops once, then replaces the wizard entry after the popstate from `go(-1)` completes.
 */
export const navigateExitFromWizard = (navigate: NavigateFunction, destination: string): void => {
  if (window.history.length <= 1) {
    navigateReplaceExitFromWizard(navigate, destination);
    return;
  }

  let completed = false;
  const finish = (): void => {
    if (completed) return;
    completed = true;
    window.removeEventListener('popstate', onPopstate, { capture: true });
    navigateReplaceExitFromWizard(navigate, destination);
  };

  const onPopstate = (): void => {
    finish();
  };

  window.addEventListener('popstate', onPopstate, { capture: true });
  window.history.go(-1);
};
