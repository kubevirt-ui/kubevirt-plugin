import { UserModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { CONSOLE_USER_SETTINGS } from '@kubevirt-utils/hooks/consoleUserSettings/useConsoleUserSettingLocalStorage/consts';
import { k8sCreate, k8sGet, k8sListItems, k8sPatch } from '@openshift-console/dynamic-plugin-sdk';
import { fleetK8sGet } from '@stolostron/multicluster-sdk';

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
  k8sListItems: jest.fn(),
  k8sPatch: jest.fn(),
}));

jest.mock('@stolostron/multicluster-sdk', () => ({
  fleetK8sGet: jest.fn(),
}));

const mockedK8sGet = k8sGet as jest.Mock;
const mockedK8sCreate = k8sCreate as jest.Mock;
const mockedK8sListItems = k8sListItems as jest.Mock;
const mockedK8sPatch = k8sPatch as jest.Mock;
const mockedFleetK8sGet = fleetK8sGet as jest.Mock;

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
  mockedK8sListItems.mockResolvedValue([]);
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
    },
  );

  it('creates the ConfigMap only when it does not exist (404)', async () => {
    mockGets({ legacy: { columns: { vms: ['name'] } }, userSettings: httpError(404) });

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(mockedK8sCreate).toHaveBeenCalledTimes(1);
    expect(mockedK8sPatch).not.toHaveBeenCalled();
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

  it('migrates SSH keys from spoke clusters and skips the hub local-cluster entry', async () => {
    mockedK8sListItems.mockResolvedValue([
      { metadata: { labels: { 'local-cluster': 'true' }, name: 'local-cluster' } },
      { metadata: { name: 'spoke-a' } },
      { metadata: { name: 'spoke-b' } },
    ]);

    mockedK8sGet.mockImplementation(
      ({ model, name, ns }: { model: { kind: string }; name?: string; ns?: string }) => {
        if (model.kind === 'User') return Promise.resolve(USER);
        if (name === 'kubevirt-user-settings') {
          return Promise.resolve(legacyMapOf({ ssh: { default: 'hub-key' } }));
        }
        if (name === USER_SETTINGS_CONFIG_MAP && ns === 'openshift-console-user-settings') {
          return Promise.resolve({
            data: { 'kubevirt.ssh.spoke-b': JSON.stringify({ ns1: 'already-set' }) },
          });
        }
        return Promise.reject(httpError(404));
      },
    );

    mockedFleetK8sGet.mockImplementation(
      ({ cluster, model, name }: { cluster?: string; model: { kind: string }; name?: string }) => {
        if (model.kind === 'User') return Promise.resolve(USER);
        if (name === 'kubevirt-user-settings' && cluster === 'spoke-a') {
          return Promise.resolve(
            legacyMapOf({ columns: { vms: ['name'] }, ssh: { ns1: 'key-a' } }),
          );
        }
        if (name === 'kubevirt-user-settings' && cluster === 'spoke-b') {
          return Promise.resolve(legacyMapOf({ ssh: { ns1: 'key-b' } }));
        }
        return Promise.reject(httpError(404));
      },
    );

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(mockedFleetK8sGet).not.toHaveBeenCalledWith(
      expect.objectContaining({ cluster: 'local-cluster' }),
    );
    expect(mockedK8sPatch).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          {
            op: 'add',
            path: '/data/kubevirt.ssh',
            value: JSON.stringify({ default: 'hub-key' }),
          },
        ],
      }),
    );
    expect(mockedK8sPatch).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          {
            op: 'add',
            path: '/data/kubevirt.ssh.spoke-a',
            value: JSON.stringify({ ns1: 'key-a' }),
          },
        ],
      }),
    );
    expect(mockedK8sPatch).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: [expect.objectContaining({ path: '/data/kubevirt.ssh.spoke-b' })],
      }),
    );
  });

  it('migrates spoke SSH keys even when hub legacy ConfigMap is missing and ignores failing spokes', async () => {
    mockedK8sListItems.mockResolvedValue([
      { metadata: { name: 'spoke-down' } },
      { metadata: { name: 'spoke-ok' } },
    ]);

    mockedK8sGet.mockImplementation(
      ({ model, name, ns }: { model: { kind: string }; name?: string; ns?: string }) => {
        if (model.kind === 'User') return Promise.resolve(USER);
        if (name === USER_SETTINGS_CONFIG_MAP && ns === 'openshift-console-user-settings') {
          return Promise.reject(httpError(404));
        }
        return Promise.reject(httpError(404));
      },
    );

    mockedFleetK8sGet.mockImplementation(
      ({ cluster, model, name }: { cluster?: string; model: { kind: string }; name?: string }) => {
        if (cluster === 'spoke-down') return Promise.reject(httpError(503));
        if (model.kind === 'User') return Promise.resolve(USER);
        if (name === 'kubevirt-user-settings' && cluster === 'spoke-ok') {
          return Promise.resolve(legacyMapOf({ ssh: { default: 'spoke-key' } }));
        }
        return Promise.reject(httpError(404));
      },
    );

    await ensureLegacyKubevirtUserSettingsMigrated('openshift-cnv');

    expect(mockedK8sCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          data: {
            'kubevirt.ssh.spoke-ok': JSON.stringify({ default: 'spoke-key' }),
          },
        }),
      }),
    );
  });
});
