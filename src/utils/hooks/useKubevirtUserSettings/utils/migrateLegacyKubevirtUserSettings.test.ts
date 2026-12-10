import { UserModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { CONSOLE_USER_SETTINGS } from '@kubevirt-utils/hooks/consoleUserSettings/useConsoleUserSettingLocalStorage/consts';
import { k8sCreate, k8sGet, k8sPatch } from '@openshift-console/dynamic-plugin-sdk';

import { isLegacyMigrationSettled } from '../legacyMigrationState';

import {
  ensureLegacyKubevirtUserSettingsMigrated,
  resetLegacyKubevirtUserSettingsMigration,
} from './migrateLegacyKubevirtUserSettings';

jest.mock('js-sha256', () => ({
  sha256: (value: string) => `hash-${value}`,
}));

jest.mock('@openshift-console/dynamic-plugin-sdk', () => ({
  k8sCreate: jest.fn(),
  k8sGet: jest.fn(),
  k8sPatch: jest.fn(),
}));

const mockedK8sGet = k8sGet as jest.Mock;
const mockedK8sCreate = k8sCreate as jest.Mock;
const mockedK8sPatch = k8sPatch as jest.Mock;

const USER = { metadata: { name: 'alice', uid: 'uid-alice' } };
const USER_SETTINGS_CONFIG_MAP = 'user-settings-hash-alice';

const httpError = (code: number) => Object.assign(new Error(`HTTP ${code}`), { code });

const legacyMapOf = (legacy: unknown) => ({
  data: { 'uid-alice': JSON.stringify(legacy) },
});

const mockGets = ({
  legacy,
  userSettings,
}: {
  legacy: unknown;
  userSettings: Error | Record<string, unknown>;
}) => {
  mockedK8sGet.mockImplementation(
    ({ model, name, ns }: { model: { kind: string }; name?: string; ns?: string }) => {
      if (model.kind === 'User') return Promise.resolve(USER);
      if (name === 'kubevirt-user-settings') return Promise.resolve(legacyMapOf(legacy));
      if (name === USER_SETTINGS_CONFIG_MAP && ns === 'openshift-console-user-settings') {
        return userSettings instanceof Error
          ? Promise.reject(userSettings)
          : Promise.resolve(userSettings);
      }
      return Promise.reject(httpError(404));
    },
  );
};

beforeEach(() => {
  jest.clearAllMocks();
  resetLegacyKubevirtUserSettingsMigration();
  localStorage.clear();
  window.SERVER_FLAGS = {
    authDisabled: false,
    branding: 'okd',
    userSettingsLocation: CONSOLE_USER_SETTINGS.LOCATION.CONFIGMAP,
  };
});

describe('ensureLegacyKubevirtUserSettingsMigrated', () => {
  it('copies legacy values when no kubevirt keys are present', async () => {
    mockedK8sGet.mockImplementation(
      ({ model, name, ns }: { model: { kind: string }; name?: string; ns?: string }) => {
        if (model === UserModel || model.kind === 'User') return Promise.resolve(USER);
        if (name === 'kubevirt-user-settings') {
          return Promise.resolve({
            data: { 'uid-alice': JSON.stringify({ columns: { vms: ['name'] } }) },
          });
        }
        if (name === USER_SETTINGS_CONFIG_MAP && ns === 'openshift-console-user-settings') {
          return Promise.reject(httpError(404));
        }
        return Promise.reject(httpError(404));
      },
    );

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(mockedK8sCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          data: {
            'kubevirt.columns': JSON.stringify({ vms: ['name'] }),
          },
        }),
      }),
    );
  });

  it('does not overwrite existing keys and copies only missing legacy keys', async () => {
    mockedK8sGet.mockImplementation(
      ({ model, name, ns }: { model: { kind: string }; name?: string; ns?: string }) => {
        if (model.kind === 'User') return Promise.resolve(USER);
        if (name === USER_SETTINGS_CONFIG_MAP && ns === 'openshift-console-user-settings') {
          return Promise.resolve({
            data: { 'kubevirt.columns': JSON.stringify({ vms: ['status'] }) },
          });
        }
        if (name === 'kubevirt-user-settings') {
          return Promise.resolve({
            data: {
              'uid-alice': JSON.stringify({
                columns: { vms: ['name'] },
                onboardingPopoversHidden: { navCollapse: true },
              }),
            },
          });
        }
        return Promise.reject(new Error('not found'));
      },
    );

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(mockedK8sCreate).not.toHaveBeenCalled();
    expect(mockedK8sPatch).toHaveBeenCalledTimes(1);
    expect(mockedK8sPatch).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          {
            op: 'add',
            path: '/data/kubevirt.onboardingPopoversHidden',
            value: JSON.stringify({ navCollapse: true }),
          },
        ],
      }),
    );
  });

  it('never replaces the whole /data map', async () => {
    mockGets({
      legacy: { columns: { vms: ['name'] }, ssh: { ns1: 's1' } },
      userSettings: { data: { 'console.pinnedResources': '{}' } },
    });

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    const patches = mockedK8sPatch.mock.calls.flatMap(([{ data }]) => data);
    expect(patches).toEqual([
      { op: 'add', path: '/data/kubevirt.columns', value: JSON.stringify({ vms: ['name'] }) },
      { op: 'add', path: '/data/kubevirt.ssh', value: JSON.stringify({ ns1: 's1' }) },
    ]);
    expect(patches.some(({ path }: { path: string }) => path === '/data')).toBe(false);
  });

  it('adds /data first when the existing ConfigMap has no data', async () => {
    mockGets({ legacy: { columns: { vms: ['name'] } }, userSettings: { metadata: {} } });

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(mockedK8sPatch).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          { op: 'add', path: '/data', value: {} },
          { op: 'add', path: '/data/kubevirt.columns', value: JSON.stringify({ vms: ['name'] }) },
        ],
      }),
    );
  });

  it('recovers from a concurrent ConfigMap create (409) by patching the existing one', async () => {
    let configMapReads = 0;
    mockedK8sGet.mockImplementation(
      ({ model, name }: { model: { kind: string }; name?: string }) => {
        if (model.kind === 'User') return Promise.resolve(USER);
        if (name === 'kubevirt-user-settings') {
          return Promise.resolve(legacyMapOf({ columns: { vms: ['name'] } }));
        }
        configMapReads += 1;
        // Missing on the first read, created by someone else right before our create
        return configMapReads === 1
          ? Promise.reject(httpError(404))
          : Promise.resolve({ data: { 'console.pinnedResources': '{}' } });
      },
    );
    mockedK8sCreate.mockRejectedValueOnce(httpError(409));

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(mockedK8sCreate).toHaveBeenCalledTimes(1);
    expect(mockedK8sPatch).toHaveBeenCalledTimes(1);
    expect(mockedK8sPatch).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          { op: 'add', path: '/data/kubevirt.columns', value: JSON.stringify({ vms: ['name'] }) },
        ],
      }),
    );
  });

  it.each([403, 500])(
    'aborts without creating the ConfigMap when reading it fails with %s',
    async (code) => {
      mockGets({ legacy: { columns: { vms: ['name'] } }, userSettings: httpError(code) });

      await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

      expect(mockedK8sCreate).not.toHaveBeenCalled();
      expect(mockedK8sPatch).not.toHaveBeenCalled();
      expect(isLegacyMigrationSettled()).toBe(true);
    },
  );

  it('creates the ConfigMap only when it does not exist (404)', async () => {
    mockGets({ legacy: { columns: { vms: ['name'] } }, userSettings: httpError(404) });

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(mockedK8sCreate).toHaveBeenCalledTimes(1);
    expect(mockedK8sPatch).not.toHaveBeenCalled();
  });

  it('settles the migration state even when a write fails', async () => {
    mockGets({ legacy: { columns: { vms: ['name'] } }, userSettings: httpError(404) });
    mockedK8sCreate.mockRejectedValue(httpError(500));

    expect(isLegacyMigrationSettled()).toBe(false);
    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(isLegacyMigrationSettled()).toBe(true);
  });

  it('only imports whitelisted, valid legacy settings', async () => {
    mockGets({
      legacy: {
        columns: { vms: ['name'] },
        evil: { a: 1 },
        ssh: 'not-an-object',
      },
      userSettings: httpError(404),
    });

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(mockedK8sCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          data: { 'kubevirt.columns': JSON.stringify({ vms: ['name'] }) },
        }),
      }),
    );
    expect(mockedK8sPatch).not.toHaveBeenCalled();
  });
});
