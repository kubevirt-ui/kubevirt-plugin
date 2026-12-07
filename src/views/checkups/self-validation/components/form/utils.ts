import type { TFunction } from 'i18next';

import type { ClaimPropertySets } from '@kubevirt-utils/types/storage';
import { isValidUrl } from '@kubevirt-utils/utils/validation';

import { TEST_SUITES } from '../../utils/checkupConfigConstants';

/** Empty is valid (optional field). Non-empty values must be absolute http(s) URLs. */
export const isValidWinImageDownloadUrl = (url: string): boolean =>
  isValidUrl(url, { allowEmpty: true });

/** Connected Microsoft download path sends EULA acceptance; disconnected does not. */
export const shouldAcceptWindowsEula = (
  windowsServerTesting: boolean,
  isDisconnectedEnvironment: boolean,
): boolean => windowsServerTesting && !isDisconnectedEnvironment;

/** EULA is required only for connected Windows testing (Microsoft download path). */
export const isEulaPendingConfirmation = (
  windowsServerTesting: boolean,
  isDisconnectedEnvironment: boolean,
  isEulaConfirmed: boolean,
): boolean =>
  shouldAcceptWindowsEula(windowsServerTesting, isDisconnectedEnvironment) && !isEulaConfirmed;

export const getWinImageDownloadUrlMessages = (
  t: TFunction,
  isDisconnectedEnvironment: boolean,
): { error: string; helper: string } =>
  isDisconnectedEnvironment
    ? {
        error: t(
          'Enter a valid http or https URL, or apply the golden-image manifest before running.',
        ),
        helper: t(
          'Enter the URL of your Windows ISO, or apply the golden-image manifest before running.',
        ),
      }
    : {
        error: t('Enter a valid http or https URL, or leave empty to use the default Windows ISO.'),
        helper: t(
          'Leave empty to use the default Windows ISO URL, or enter a custom download URL.',
        ),
      };

export const addTestSuite = (prev: string[], value: string): string[] => {
  const updated = new Set([...prev, value]);
  return TEST_SUITES.filter((suite) => updated.has(suite));
};

export const removeTestSuite = (prev: string[], value: string): string[] =>
  prev.filter((suite) => suite !== value);

export const addStorageCapability = (prev: string[], value: string): string[] =>
  Array.from(new Set([...prev, value]));

export const removeStorageCapability = (prev: string[], value: string): string[] =>
  prev.filter((cap) => cap !== value);

export const buildStorageProfileDerivedKey = (
  effectiveStorageClass: string,
  claimPropertySets: ClaimPropertySets | null | undefined,
): string => {
  if (!effectiveStorageClass) return '';
  if (!claimPropertySets?.length) return `${effectiveStorageClass}:empty`;

  return `${effectiveStorageClass}:${JSON.stringify(
    claimPropertySets.map((set) => ({
      accessModes: set.accessModes,
      volumeMode: set.volumeMode,
    })),
  )}`;
};

export const getTestSuitesToggleTitle = (selectedTestSuites: string[], t: TFunction): string => {
  if (selectedTestSuites.length === TEST_SUITES.length) return t('All');
  return t('Test suites');
};
