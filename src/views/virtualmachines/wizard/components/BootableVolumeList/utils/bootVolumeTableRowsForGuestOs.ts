import { type PreferenceOption } from '@kubevirt-utils/components/AddBootableVolumeModal/types';
import type { BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import { OS_NAME_TYPES } from '@kubevirt-utils/resources/template';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import type { BootVolumeTableRow } from '@virtualmachines/wizard/utils/types';

import { expandVolumesToTableRows } from './tableRowUtils';
import { filterBootableVolumesByPreferences, getOsNameFromPreference } from './utils';

export const getBootVolumeTableRowsForGuestOs = (
  bootableVolumes: BootableVolume[],
  guestOperatingSystem?: PreferenceOption,
): BootVolumeTableRow[] => {
  const preferenceNames =
    guestOperatingSystem?.availablePreferences?.map((preference) => preference.name) ??
    (guestOperatingSystem?.name ? [guestOperatingSystem.name] : []);
  const filteredVolumes = filterBootableVolumesByPreferences(bootableVolumes, preferenceNames);

  return expandVolumesToTableRows(filteredVolumes, guestOperatingSystem);
};

export const pickDefaultBootVolumeTableRow = (
  tableRows: BootVolumeTableRow[],
  guestOperatingSystem?: PreferenceOption,
): BootVolumeTableRow | undefined => {
  if (isEmpty(tableRows)) return undefined;

  if (getOsNameFromPreference(guestOperatingSystem?.name) === OS_NAME_TYPES.Windows) {
    return tableRows.find((row) => row.variant.toLowerCase() === 'virtio') ?? tableRows[0];
  }

  return tableRows[0];
};
