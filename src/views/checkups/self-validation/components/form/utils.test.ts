import { type TFunction } from 'i18next';

import { t as translate } from '@kubevirt-utils/hooks/useKubevirtTranslation';

import {
  getWinImageDownloadUrlMessages,
  isEulaPendingConfirmation,
  isValidWinImageDownloadUrl,
  shouldAcceptWindowsEula,
} from './utils';

const t = translate as TFunction;

describe('isValidWinImageDownloadUrl', () => {
  it('should allow empty values', () => {
    expect(isValidWinImageDownloadUrl('')).toBe(true);
    expect(isValidWinImageDownloadUrl('   ')).toBe(true);
  });

  it('should allow http and https URLs', () => {
    expect(isValidWinImageDownloadUrl('https://example.com/windows.iso')).toBe(true);
    expect(isValidWinImageDownloadUrl('http://mirror.local/win.iso')).toBe(true);
  });

  it('should reject non-http(s) protocols', () => {
    expect(isValidWinImageDownloadUrl('file:///tmp/windows.iso')).toBe(false);
    expect(isValidWinImageDownloadUrl('javascript:alert(1)')).toBe(false);
    expect(isValidWinImageDownloadUrl('ftp://example.com/windows.iso')).toBe(false);
  });

  it('should reject malformed URLs', () => {
    expect(isValidWinImageDownloadUrl('not-a-url')).toBe(false);
    expect(isValidWinImageDownloadUrl('/relative/path.iso')).toBe(false);
  });
});

describe('isEulaPendingConfirmation', () => {
  it('should require EULA when Windows testing is on in a connected environment', () => {
    expect(isEulaPendingConfirmation(true, false, false)).toBe(true);
  });

  it('should not require EULA after it is confirmed', () => {
    expect(isEulaPendingConfirmation(true, false, true)).toBe(false);
  });

  it('should not require EULA when the environment is disconnected', () => {
    expect(isEulaPendingConfirmation(true, true, false)).toBe(false);
  });

  it('should not require EULA when Windows testing is off', () => {
    expect(isEulaPendingConfirmation(false, false, false)).toBe(false);
  });
});

describe('shouldAcceptWindowsEula', () => {
  it('should accept EULA for connected Windows testing', () => {
    expect(shouldAcceptWindowsEula(true, false)).toBe(true);
  });

  it('should not accept EULA for disconnected Windows testing', () => {
    expect(shouldAcceptWindowsEula(true, true)).toBe(false);
  });

  it('should not accept EULA when Windows testing is off', () => {
    expect(shouldAcceptWindowsEula(false, false)).toBe(false);
  });
});

describe('getWinImageDownloadUrlMessages', () => {
  it('should return connected helper and error copy', () => {
    expect(getWinImageDownloadUrlMessages(t, false)).toEqual({
      error: 'Enter a valid http or https URL, or leave empty to use the default Windows ISO.',
      helper: 'Leave empty to use the default Windows ISO URL, or enter a custom download URL.',
    });
  });

  it('should return disconnected helper and error copy', () => {
    expect(getWinImageDownloadUrlMessages(t, true)).toEqual({
      error: 'Enter a valid http or https URL, or apply the golden-image manifest before running.',
      helper:
        'Enter the URL of your Windows ISO, or apply the golden-image manifest before running.',
    });
  });
});
