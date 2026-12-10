import { type Dispatch, type SetStateAction } from 'react';

import useIsACMPage from '@multicluster/useIsACMPage';
import { useUserPreference } from '@openshift-console/dynamic-plugin-sdk';
import { useSignals } from '@preact/signals-react/runtime';
import { useHubClusterName } from '@stolostron/multicluster-sdk';

import { useLegacyMigrationSettled } from './legacyMigrationState';
import { USER_SETTINGS_KEYS } from './utils/const';
import { getUserPreferenceKey } from './utils/getUserPreferenceKey';
import { type UserSettingsState } from './utils/userSettingsInitialState';

export { getUserPreferenceKey };

export type KubevirtUserSettingResult<T> = [
  value: T,
  setValue: Dispatch<SetStateAction<T>>,
  loaded: boolean,
  error: Error | undefined,
];

/**
 * Stores a kubevirt user setting in the SDK user preferences (console `user-settings` ConfigMap
 * or local storage, owned by the current user), instead of the shared `kubevirt-user-settings`
 * ConfigMap.
 *
 * SSH keys are cluster scoped: the local cluster (Virtualization, `cluster` undefined/empty) and the
 * hub cluster (Fleet Virtualization, `cluster === hubClusterName`) share the same `kubevirt.ssh` key;
 * only managed spoke clusters use `kubevirt.ssh.<cluster>`.
 *
 * Legacy values are copied in one shot at plugin load (see `operatorNamespace`); this hook only
 * reads and updates via `useUserPreference`, and reports `loaded` only once that migration settled
 * (bounded by a fallback timeout) so consumers never act on defaults that are about to be filled in.
 */
const useKubevirtUserSettings = <K extends keyof UserSettingsState>(
  key: K,
  cluster?: string,
): KubevirtUserSettingResult<UserSettingsState[K]> => {
  useSignals();
  // Only the path matters here: skip the active perspective sync (URL redirect) side effect
  const isACMPage = useIsACMPage({ activePerspectiveSync: false });
  // The SDK types the error as `any`
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const [hubClusterName, hubClusterLoaded, hubClusterError] = useHubClusterName();
  const legacyMigrationSettled = useLegacyMigrationSettled();

  // Without ACM, useHubClusterName never loads, so only wait for it on ACM pages. A failed lookup
  // must not keep the setting waiting forever.
  const waitingForHubClusterName =
    isACMPage &&
    key === USER_SETTINGS_KEYS.ssh &&
    Boolean(cluster) &&
    !hubClusterLoaded &&
    !hubClusterError;

  const preferenceKey = getUserPreferenceKey(key, cluster, hubClusterName);

  const [preference, setPreference, preferenceLoaded] = useUserPreference<UserSettingsState[K]>(
    preferenceKey,
    undefined,
    true,
  );

  const value = waitingForHubClusterName ? undefined : preference;
  const loaded = preferenceLoaded && !waitingForHubClusterName && legacyMigrationSettled;

  return [value, setPreference, loaded, undefined];
};

export default useKubevirtUserSettings;
