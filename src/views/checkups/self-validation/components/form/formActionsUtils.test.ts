import { type TFunction } from 'i18next';

import { t as translate } from '@kubevirt-utils/hooks/useKubevirtTranslation';

import { type ActionState } from '../actions/CheckupsSelfValidationActionsUtils';
import {
  buildCreateSelfValidationOptions,
  getFormSubmitActionState,
  getInvalidWinImageDownloadUrlError,
  getWinImageDownloadUrlForSubmit,
  hasRunningSelfValidationCheckup,
  isSelfValidationFormValid,
  isSelfValidationSubmitDisabled,
  shouldShowRunningCheckupTooltip,
} from './formActionsUtils';

const t = translate as TFunction;

describe('getFormSubmitActionState', () => {
  it('should enable run when permitted and no jobs are running', () => {
    expect(getFormSubmitActionState(true, [])).toEqual({
      configMapInfo: null,
      isEnabled: true,
      showWarning: false,
    });
  });

  it('should warn and disable when a checkup job is already running', () => {
    const runningJob = {
      metadata: { name: 'job-1', namespace: 'default' },
      spec: {
        template: {
          spec: {
            containers: [{ env: [{ name: 'CONFIGMAP_NAME', value: 'checkup-cm' }] }],
          },
        },
      },
    };

    const state = getFormSubmitActionState(true, [runningJob as never]);
    expect(state.isEnabled).toBe(false);
    expect(state.showWarning).toBe(true);
    expect(state.configMapInfo?.name).toBe('checkup-cm');
  });
});

describe('hasRunningSelfValidationCheckup', () => {
  it('should detect a blocked running checkup from action state', () => {
    const running: ActionState = {
      configMapInfo: { name: 'cm', namespace: 'ns' },
      isEnabled: false,
      showWarning: true,
    };
    expect(hasRunningSelfValidationCheckup(running)).toBe(true);
    expect(
      hasRunningSelfValidationCheckup({
        configMapInfo: null,
        isEnabled: true,
        showWarning: false,
      }),
    ).toBe(false);
  });
});

describe('shouldShowRunningCheckupTooltip', () => {
  it('should require a running checkup warning and config map info', () => {
    const withInfo: ActionState = {
      configMapInfo: { name: 'cm', namespace: 'ns' },
      isEnabled: false,
      showWarning: true,
    };
    expect(shouldShowRunningCheckupTooltip(true, withInfo)).toBe(true);
    expect(
      shouldShowRunningCheckupTooltip(true, {
        ...withInfo,
        configMapInfo: null,
      }),
    ).toBe(false);
    expect(shouldShowRunningCheckupTooltip(false, withInfo)).toBe(false);
  });
});

describe('isSelfValidationFormValid', () => {
  it('should require name, image, and at least one suite', () => {
    expect(
      isSelfValidationFormValid({
        checkupImage: 'image',
        name: 'checkup',
        selectedTestSuites: ['compute'],
      }),
    ).toBe(true);
    expect(
      isSelfValidationFormValid({
        checkupImage: 'image',
        name: '',
        selectedTestSuites: ['compute'],
      }),
    ).toBe(false);
    expect(
      isSelfValidationFormValid({
        checkupImage: 'image',
        name: 'checkup',
        selectedTestSuites: [],
      }),
    ).toBe(false);
  });
});

describe('isSelfValidationSubmitDisabled', () => {
  it('should disable when submitting, invalid, blocked by EULA, or checkup running', () => {
    const base = {
      eulaPendingConfirmation: false,
      hasRunningCheckup: false,
      isActionEnabled: true,
      isFormValid: true,
      isSubmitting: false,
    };

    expect(isSelfValidationSubmitDisabled(base)).toBe(false);
    expect(isSelfValidationSubmitDisabled({ ...base, isSubmitting: true })).toBe(true);
    expect(isSelfValidationSubmitDisabled({ ...base, isFormValid: false })).toBe(true);
    expect(isSelfValidationSubmitDisabled({ ...base, eulaPendingConfirmation: true })).toBe(true);
    expect(isSelfValidationSubmitDisabled({ ...base, hasRunningCheckup: true })).toBe(true);
    expect(isSelfValidationSubmitDisabled({ ...base, isActionEnabled: false })).toBe(true);
  });
});

describe('getInvalidWinImageDownloadUrlError', () => {
  it('should return null for empty or valid URLs', () => {
    expect(
      getInvalidWinImageDownloadUrlError(t, {
        isDisconnectedEnvironment: false,
        windowsServerTesting: true,
        winImageDownloadUrl: '',
      }),
    ).toBeNull();
    expect(
      getInvalidWinImageDownloadUrlError(t, {
        isDisconnectedEnvironment: false,
        windowsServerTesting: true,
        winImageDownloadUrl: 'https://example.com/win.iso',
      }),
    ).toBeNull();
  });

  it('should return the disconnected error message for invalid URLs', () => {
    expect(
      getInvalidWinImageDownloadUrlError(t, {
        isDisconnectedEnvironment: true,
        windowsServerTesting: true,
        winImageDownloadUrl: 'not-a-url',
      }),
    ).toBe('Enter a valid http or https URL, or apply the golden-image manifest before running.');
  });

  it('should return the connected error message for invalid URLs', () => {
    expect(
      getInvalidWinImageDownloadUrlError(t, {
        isDisconnectedEnvironment: false,
        windowsServerTesting: true,
        winImageDownloadUrl: 'not-a-url',
      }),
    ).toBe('Enter a valid http or https URL, or leave empty to use the default Windows ISO.');
  });
});

describe('getWinImageDownloadUrlForSubmit', () => {
  it('should return trimmed URL only when Windows testing is enabled', () => {
    expect(
      getWinImageDownloadUrlForSubmit({
        windowsServerTesting: true,
        winImageDownloadUrl: '  https://mirror.local/win.iso  ',
      }),
    ).toBe('https://mirror.local/win.iso');
    expect(
      getWinImageDownloadUrlForSubmit({
        windowsServerTesting: false,
        winImageDownloadUrl: 'https://mirror.local/win.iso',
      }),
    ).toBeUndefined();
    expect(
      getWinImageDownloadUrlForSubmit({
        windowsServerTesting: true,
        winImageDownloadUrl: '   ',
      }),
    ).toBeUndefined();
  });
});

describe('buildCreateSelfValidationOptions', () => {
  const base = {
    checkupImage: 'image',
    cluster: 'local-cluster',
    isDryRun: false,
    name: 'checkup',
    namespace: 'default',
    pvcSize: '10Gi',
    selectedTestSuites: ['compute'],
  };

  it('should accept EULA and URL for connected Windows testing', () => {
    expect(
      buildCreateSelfValidationOptions({
        ...base,
        isDisconnectedEnvironment: false,
        windowsServerTesting: true,
        winImageDownloadUrl: ' https://example.com/win.iso ',
      }),
    ).toMatchObject({
      acceptWindowsEula: true,
      winImageDownloadUrl: 'https://example.com/win.iso',
    });
  });

  it('should omit EULA for disconnected Windows testing while keeping the URL', () => {
    expect(
      buildCreateSelfValidationOptions({
        ...base,
        isDisconnectedEnvironment: true,
        windowsServerTesting: true,
        winImageDownloadUrl: 'https://mirror.local/win.iso',
      }),
    ).toMatchObject({
      acceptWindowsEula: false,
      winImageDownloadUrl: 'https://mirror.local/win.iso',
    });
  });

  it('should omit EULA and URL for disconnected Windows testing with empty URL (DataSource path)', () => {
    expect(
      buildCreateSelfValidationOptions({
        ...base,
        isDisconnectedEnvironment: true,
        windowsServerTesting: true,
        winImageDownloadUrl: '   ',
      }),
    ).toMatchObject({
      acceptWindowsEula: false,
      winImageDownloadUrl: undefined,
    });
  });
});
