import { ConfigMapModel, UserModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type IoK8sApiCoreV1ConfigMap } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import {
  readConsoleUserSettingsLocalStorage,
  writeConsoleUserSettingsLocalStorage,
} from '@kubevirt-utils/hooks/consoleUserSettings/useConsoleUserSettingLocalStorage/utils';
import {
  isConsoleUserSettingsLocalStorage,
  upsertConsoleUserSetting,
} from '@kubevirt-utils/hooks/consoleUserSettings/utils';
import {
  CONSOLE_USER_SETTINGS_CONFIG_MAP_PREFIX,
  CONSOLE_USER_SETTINGS_NAMESPACE,
} from '@kubevirt-utils/hooks/useConsoleUserSettingsConfigMap/useConsoleUserSettingsConfigMap';
import { hashUsernameForSettings } from '@kubevirt-utils/hooks/useConsoleUserSettingsConfigMap/utils';
import { getName, getUID } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import { k8sGet, type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

import {
  buildLegacyPreferenceEntries,
  getLegacyUserSettings,
  getSpokeLegacySSHSettings,
  type LegacyUserSettings,
} from './legacyUserSettings';

let migrationPromise: Promise<void> | undefined;

const omitExistingPreferenceKeys = <T extends Record<string, T[keyof T]>>(
  entries: T,
  existingStorageKeys: Set<string>,
): Partial<T> =>
  Object.fromEntries(
    Object.entries(entries).filter(([key]) => !existingStorageKeys.has(key)),
  ) as Partial<T>;

type ConsoleUserSettingsTarget = {
  configMapName: string;
  userConfigMap: IoK8sApiCoreV1ConfigMap | undefined;
  userName: string;
};

const isNotFoundError = (error: unknown): boolean => {
  const { code, response } = (error ?? {}) as { code?: number; response?: { status?: number } };
  return code === 404 || response?.status === 404;
};

/**
 * Resolves the current user's console settings ConfigMap. `userConfigMap` is undefined only when the
 * ConfigMap does not exist (404); any other failure (403, 5xx, network) rejects so the migration
 * aborts instead of trying to create a ConfigMap that may already exist.
 */
const getConsoleUserSettingsTarget = async (): Promise<ConsoleUserSettingsTarget | undefined> => {
  const user = await k8sGet<K8sResourceCommon>({ model: UserModel, name: '~' });
  const userName = hashUsernameForSettings(getName(user) ?? '', getUID(user));

  if (!userName) {
    return undefined;
  }

  const configMapName = `${CONSOLE_USER_SETTINGS_CONFIG_MAP_PREFIX}${userName}`;

  try {
    const userConfigMap = await k8sGet<IoK8sApiCoreV1ConfigMap>({
      model: ConfigMapModel,
      name: configMapName,
      ns: CONSOLE_USER_SETTINGS_NAMESPACE,
    });

    return { configMapName, userConfigMap, userName };
  } catch (error) {
    if (!isNotFoundError(error)) throw error;

    return { configMapName, userConfigMap: undefined, userName };
  }
};

/**
 * Copies the missing keys one at a time with `upsertConsoleUserSetting`: every key is an atomic
 * per-key JSON patch (never a whole `/data` replace that could drop keys written concurrently by
 * the user preferences), and creating the ConfigMap recovers from a concurrent create (409).
 */
const migrateToConfigMap = async (
  legacy: LegacyUserSettings,
  spokeSSHByCluster: Record<string, Record<string, string>>,
): Promise<void> => {
  const target = await getConsoleUserSettingsTarget();
  if (!target) {
    return;
  }

  const { configMapName, userName } = target;
  let { userConfigMap } = target;

  const existingKeys = new Set(Object.keys(userConfigMap?.data ?? {}));
  const preferenceData = omitExistingPreferenceKeys(
    buildLegacyPreferenceEntries(legacy, spokeSSHByCluster, (value) => JSON.stringify(value)),
    existingKeys,
  );

  for (const [key, serializedValue] of Object.entries(preferenceData)) {
    await upsertConsoleUserSetting({
      configMapName,
      key,
      serializedValue,
      userConfigMap,
      userName,
    });

    // After the first write the ConfigMap exists: following keys are patched instead of created
    userConfigMap = {
      ...(userConfigMap ?? {
        apiVersion: 'v1',
        kind: 'ConfigMap',
        metadata: { name: configMapName, namespace: CONSOLE_USER_SETTINGS_NAMESPACE },
      }),
      data: { ...(userConfigMap?.data ?? {}), [key]: serializedValue },
    };
  }
};

const runLegacyKubevirtUserSettingsMigration = async (operatorNamespace: string): Promise<void> => {
  const [legacy, spokeSSHByCluster] = await Promise.all([
    getLegacyUserSettings(operatorNamespace),
    getSpokeLegacySSHSettings(operatorNamespace),
  ]);

  if (isEmpty(legacy) && isEmpty(spokeSSHByCluster)) {
    return;
  }

  if (isConsoleUserSettingsLocalStorage()) {
    const existingKeys = new Set(Object.keys(readConsoleUserSettingsLocalStorage()));
    const preferenceEntries = omitExistingPreferenceKeys(
      buildLegacyPreferenceEntries(legacy, spokeSSHByCluster, (value) => value),
      existingKeys,
    );

    if (isEmpty(preferenceEntries)) {
      return;
    }

    writeConsoleUserSettingsLocalStorage({
      ...readConsoleUserSettingsLocalStorage(),
      ...preferenceEntries,
    });
    return;
  }

  await migrateToConfigMap(legacy, spokeSSHByCluster);
};

/**
 * Starts a one-time legacy migration (direct localStorage write or ConfigMap create/patch).
 * Not tied to `useUserPreference`.
 */
export const startLegacyKubevirtUserSettingsMigration = (operatorNamespace: string): void => {
  migrationPromise ??= runLegacyKubevirtUserSettingsMigration(operatorNamespace).catch(
    () => undefined,
  );
};

export const awaitLegacyKubevirtUserSettingsMigration = (): Promise<void> =>
  migrationPromise ?? Promise.resolve();

/** @internal Test helper */
export const resetLegacyKubevirtUserSettingsMigration = (): void => {
  migrationPromise = undefined;
};

/** @internal Tests only */
export const ensureLegacyKubevirtUserSettingsMigrated = (
  operatorNamespace: string,
): Promise<void> => {
  startLegacyKubevirtUserSettingsMigration(operatorNamespace);
  return awaitLegacyKubevirtUserSettingsMigration();
};
