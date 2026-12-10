import {
  type V1beta1VirtualMachineClusterPreference,
  type V1beta1VirtualMachinePreference,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  DEFAULT_PREFERENCE_LABEL,
  PREFERENCE_DISPLAY_NAME_KEY,
} from '@kubevirt-utils/constants/instancetypes-and-preferences';
import { ALL_PROJECTS } from '@kubevirt-utils/hooks/constants';
import { type PaginationState } from '@kubevirt-utils/hooks/usePagination/utils/types';
import { getPreference } from '@kubevirt-utils/resources/bootableresources/helpers';
import { type BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import {
  getAnnotation,
  getLabel,
  type NamespacedResourceMap,
  type ResourceMap,
} from '@kubevirt-utils/resources/shared';
import { LINUX, OS_NAME_TYPES } from '@kubevirt-utils/resources/template';
import { OS_IMAGES_NS } from '@kubevirt-utils/utils/utils';

export const isLinuxGenericPreference = (preference: string): boolean =>
  preference === 'linux' || preference.startsWith('linux.') || preference.startsWith('linux-');

export const filterBootableVolumesByPreference = (
  bootableVolumes: BootableVolume[],
  preference: string,
): BootableVolume[] => {
  if (!preference) return bootableVolumes;

  if (isLinuxGenericPreference(preference)) {
    return bootableVolumes.filter((vol) => {
      const osCategory = getBootVolumeOS(vol);
      return osCategory !== OS_NAME_TYPES.rhel && osCategory !== OS_NAME_TYPES.windows;
    });
  }

  return bootableVolumes.filter((vol) => {
    const volLabel = getLabel(vol, DEFAULT_PREFERENCE_LABEL);
    if (!volLabel) return true;
    return (
      preference === volLabel ||
      preference.startsWith(`${volLabel}.`) ||
      preference.startsWith(`${volLabel}-`)
    );
  });
};

export const getBootVolumeOS = (bootVolume: BootableVolume): OS_NAME_TYPES => {
  const bootVolumePreference = getLabel(bootVolume, DEFAULT_PREFERENCE_LABEL);
  return (
    Object.values(OS_NAME_TYPES).find((osName) => bootVolumePreference?.includes(osName)) ??
    OS_NAME_TYPES.other
  );
};

export const getPaginationFromVolumeIndex =
  (volumeIndex: number) =>
  (prevPagination: PaginationState): PaginationState => {
    if (volumeIndex < 0) {
      return prevPagination;
    }

    const perPage = prevPagination.perPage;
    const page = Math.floor(volumeIndex / perPage) + 1;
    const startIndex = (page - 1) * perPage;
    const endIndex = page * perPage;

    return {
      endIndex,
      page,
      perPage,
      startIndex,
    };
  };

export const getOsNameFromPreference = (preferenceName?: string): string | undefined => {
  if (!preferenceName) {
    return undefined;
  }

  const base = preferenceName.split('.')[0].split('-')[0];
  const isRhelPreference = base === OS_NAME_TYPES.rhel;
  const isWindowsPreference = base === OS_NAME_TYPES.windows;
  const isRhelOrWindowsPreference = isRhelPreference || isWindowsPreference;

  return isRhelOrWindowsPreference ? base : LINUX;
};

export const getOSFromDefaultPreference = (
  bootableVolume: BootableVolume,
  preferencesMap: ResourceMap<V1beta1VirtualMachineClusterPreference>,
  userPreferencesMap: NamespacedResourceMap<V1beta1VirtualMachinePreference>,
): string => {
  const defaultPreference = getPreference(bootableVolume, preferencesMap, userPreferencesMap);

  const defaultPreferenceDisplayName = getAnnotation(
    defaultPreference,
    PREFERENCE_DISPLAY_NAME_KEY,
    '',
  );
  return defaultPreferenceDisplayName;
};

// Non-admin users cannot watch across namespaces, so an unset or all-projects selection
// stays scoped to the OS images namespace. Admins use ALL_PROJECTS when no namespace is selected.
export const getEffectiveVolumeNamespace = (
  volumeListNamespace: string,
  isAdmin: boolean,
): string => {
  const isNamespaceUnset = !volumeListNamespace || volumeListNamespace === ALL_PROJECTS;

  if (isNamespaceUnset) {
    return isAdmin ? ALL_PROJECTS : OS_IMAGES_NS;
  }

  return volumeListNamespace;
};
