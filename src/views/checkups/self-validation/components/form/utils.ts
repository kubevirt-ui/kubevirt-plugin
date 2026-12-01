import { isValidUrl } from '@kubevirt-utils/utils/validation';

/** Empty is valid (optional field). Non-empty values must be absolute http(s) URLs. */
export const isValidWinImageDownloadUrl = (url: string): boolean =>
  isValidUrl(url, { allowEmpty: true });
