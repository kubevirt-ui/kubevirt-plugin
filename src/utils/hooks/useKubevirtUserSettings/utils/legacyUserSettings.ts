import { ConfigMapModel, UserModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type IoK8sApiCoreV1ConfigMap } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import { ManagedClusterModel } from '@multicluster/constants';
import { kubevirtK8sGet } from '@multicluster/k8sRequests';
import { k8sListItems, type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

import { KUBEVIRT_USER_SETTINGS_CONFIG_MAP_NAME } from './const';
import { USER_SETTINGS_KEYS } from './const';
import { getUserPreferenceKey } from './getUserPreferenceKey';
import {
  type LegacyUserSettings,
  sanitizeLegacyUserSettings,
} from './legacyUserSettingsValidation';
import { type UserSettingsState } from './userSettingsInitialState';
import { parseNestedJSON } from './utils';

export type { LegacyUserSettings };

/**
 * Reads (GET only, never writes) the current user's entry of the legacy shared
 * `kubevirt-user-settings` ConfigMap, validated and reduced to the known kubevirt setting keys
 * (see `sanitizeLegacyUserSettings`). When `cluster` is provided, reads from that managed cluster.
 * It never rejects: any failure resolves to `{}`.
 */
export const getLegacyUserSettings = async (
  namespace: string,
  cluster?: string,
): Promise<LegacyUserSettings> => {
  try {
    const user = await kubevirtK8sGet<K8sResourceCommon>({ cluster, model: UserModel, name: '~' });
    const userName = user?.metadata?.uid ?? user?.metadata?.name?.replace(/[^-._a-zA-Z0-9]+/g, '-');

    if (!userName) return {};

    const configMap = await kubevirtK8sGet<IoK8sApiCoreV1ConfigMap>({
      cluster,
      model: ConfigMapModel,
      name: KUBEVIRT_USER_SETTINGS_CONFIG_MAP_NAME,
      ns: namespace,
    });

    const raw = configMap?.data?.[userName];
    if (isEmpty(raw)) return {};

    const parsed = parseNestedJSON<unknown>(raw);

    // The legacy ConfigMap is shared by all users: never trust its content as is
    return sanitizeLegacyUserSettings(parsed);
  } catch {
    // 403 / 404 / network errors: there is nothing to migrate
    return {};
  }
};

const getSpokeClusterNames = async (): Promise<string[]> => {
  try {
    const managedClusters = await k8sListItems<K8sResourceCommon>({
      model: ManagedClusterModel,
      queryParams: {},
    });

    return (managedClusters ?? [])
      .filter(
        (cluster) =>
          cluster?.metadata?.labels?.['local-cluster'] !== 'true' && Boolean(getName(cluster)),
      )
      .map((cluster) => getName(cluster) as string);
  } catch {
    return [];
  }
};

export const getSpokeLegacySSHSettings = async (
  namespace: string,
): Promise<Record<string, Record<string, string>>> => {
  const spokeClusters = await getSpokeClusterNames();
  if (isEmpty(spokeClusters)) return {};

  const results = await Promise.all(
    spokeClusters.map(async (cluster) => {
      const spokeLegacy = await getLegacyUserSettings(namespace, cluster);
      return [cluster, spokeLegacy.ssh] as const;
    }),
  );

  const sshByCluster: Record<string, Record<string, string>> = {};
  for (const [cluster, ssh] of results) {
    if (!isEmpty(ssh)) {
      sshByCluster[cluster] = ssh;
    }
  }
  return sshByCluster;
};

export const buildLegacyPreferenceEntries = <T>(
  legacy: LegacyUserSettings,
  spokeSSHByCluster: Record<string, Record<string, string>>,
  transform: (value: unknown) => T,
): Record<string, T> => {
  const entries: Record<string, T> = {};

  for (const settingKey of Object.values(USER_SETTINGS_KEYS) as (keyof UserSettingsState)[]) {
    const value = legacy[settingKey];
    if (value === undefined) continue;

    entries[getUserPreferenceKey(settingKey)] = transform(value);
  }

  for (const [cluster, ssh] of Object.entries(spokeSSHByCluster)) {
    entries[getUserPreferenceKey(USER_SETTINGS_KEYS.ssh, cluster)] = transform(ssh);
  }

  return entries;
};
