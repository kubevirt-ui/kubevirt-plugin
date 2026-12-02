import { type TFunction } from 'i18next';

import { type LabelProps } from '@patternfly/react-core';

import { type CclmCaExchangeState } from '../hooks/useCaExchange';

export const getScoreColor = (score: number): LabelProps['color'] => {
  if (score >= 70) return 'green';
  if (score >= 40) return 'yellow';
  return 'red';
};

export const getSubtitleChecks = (
  t: TFunction,
  checks: boolean[],
  checksLoaded: boolean[],
): string => {
  const subtitle: string[] = [];

  const errorChecksCount = checks.filter((check, index) => !check && checksLoaded[index]).length;
  const successChecksCount = checks.filter((check, index) => check && checksLoaded[index]).length;
  const loadingChecksCount = checksLoaded.filter((loaded) => !loaded).length;

  if (errorChecksCount > 0) {
    subtitle.push(t('{{count}} failed checks', { count: errorChecksCount }));
  }

  if (successChecksCount > 0) {
    subtitle.push(t('{{count}} successful checks', { count: successChecksCount }));
  }

  if (loadingChecksCount > 0) {
    subtitle.push(t('{{count}} in progress checks', { count: loadingChecksCount }));
  }

  return subtitle.join(', ');
};

export const getCaExchangeAlertTitle = (
  t: TFunction,
  state: CclmCaExchangeState,
  isReady: boolean,
): string => {
  switch (state) {
    case 'failure':
      return t('Peer CA trust exchange failed');
    case 'success':
      return t('Peer CA trust configured');
    case 'warning':
      return isReady
        ? t('Peer CA trust configured with warnings')
        : t('Peer CA trust exchange incomplete');
    default:
      return t('Peer CA trust exchange required');
  }
};
