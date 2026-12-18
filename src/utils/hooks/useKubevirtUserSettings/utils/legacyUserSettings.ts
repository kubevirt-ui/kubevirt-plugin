import { ConfigMapModel, UserModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type IoK8sApiCoreV1ConfigMap } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { k8sGet, type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

import { KUBEVIRT_USER_SETTINGS_CONFIG_MAP_NAME } from './const';
import {
  type LegacyUserSettings,
  sanitizeLegacyUserSettings,
} from './legacyUserSettingsValidation';
import { parseNestedJSON } from './utils';

export type { LegacyUserSettings };

/**
 * Reads (GET only, never writes) the current user's entry of the legacy shared
 * `kubevirt-user-settings` ConfigMap, validated and reduced to the known kubevirt setting keys
 * (see `sanitizeLegacyUserSettings`). It never rejects: any failure resolves to `{}`.
 */
export const getLegacyUserSettings = async (namespace: string): Promise<LegacyUserSettings> => {
  try {
    const user = await k8sGet<K8sResourceCommon>({ model: UserModel, name: '~' });
    const userName = user?.metadata?.uid ?? user?.metadata?.name?.replace(/[^-._a-zA-Z0-9]+/g, '-');

    if (!userName) return {};

    const configMap = await k8sGet<IoK8sApiCoreV1ConfigMap>({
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
