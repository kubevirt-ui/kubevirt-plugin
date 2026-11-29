import type { TFunction } from 'i18next';

import { isForbiddenError } from '@kubevirt-utils/resources/errorStatusChecks';

type LoadedError = {
  error?: unknown;
  loaded?: boolean;
};

export { isForbiddenError } from '@kubevirt-utils/resources/errorStatusChecks';

export const getClusterMetricsUnavailableTitle = (t: TFunction): string => t('Metrics unavailable');

export const getClusterMetricsUnavailableMessage = (t: TFunction): string =>
  t(
    'You do not have permission to view cluster metrics/alerts. Contact your administrator for access.',
  );

export const getClusterMetricsNotAvailableLabel = (t: TFunction): string => t('Not available');

export const hasForbiddenLoadedError = (series: LoadedError[]): boolean =>
  series.some((item) => Boolean(item.loaded) && isForbiddenError(item.error));
