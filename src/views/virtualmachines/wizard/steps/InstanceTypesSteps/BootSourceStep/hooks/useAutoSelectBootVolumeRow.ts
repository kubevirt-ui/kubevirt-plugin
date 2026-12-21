import { useEffect } from 'react';

import { type PreferenceOption } from '@kubevirt-utils/components/AddBootableVolumeModal/types';
import { ALL_PROJECTS } from '@kubevirt-utils/hooks/constants';
import usePreferencesData from '@virtualmachines/wizard/components/BootableVolumeList/hooks/usePreferencesData';
import {
  getBootVolumeTableRowsForGuestOs,
  pickDefaultBootVolumeTableRow,
} from '@virtualmachines/wizard/components/BootableVolumeList/utils/bootVolumeTableRowsForGuestOs';
import { getBootableVolumeRowData } from '@virtualmachines/wizard/components/BootableVolumeList/utils/getBootableVolumeRowData';
import { isSameTableRow } from '@virtualmachines/wizard/components/BootableVolumeList/utils/utils';
import {
  type BootVolumeTableRow,
  type OnSelectBootableVolume,
  type UseBootableVolumesValues,
  type UseInstanceTypeAndPreferencesValues,
} from '@virtualmachines/wizard/utils/types';

type UseAutoSelectBootVolumeRowArgs = {
  bootableVolumesData: UseBootableVolumesValues;
  cluster?: string;
  guestOperatingSystem?: PreferenceOption;
  instanceTypesAndPreferencesData: UseInstanceTypeAndPreferencesValues;
  onSelectBootableVolume: OnSelectBootableVolume;
  selectedTableRow?: BootVolumeTableRow;
  useBootSource: boolean;
  volumeListNamespace?: string;
};

/**
 * When the boot source step loads volumes, ensure the form has a valid table row selected:
 * first matching row by default; on Windows prefer the Virtio variant when present.
 */
const useAutoSelectBootVolumeRow = ({
  bootableVolumesData,
  cluster,
  guestOperatingSystem,
  instanceTypesAndPreferencesData,
  onSelectBootableVolume,
  selectedTableRow,
  useBootSource,
  volumeListNamespace,
}: UseAutoSelectBootVolumeRowArgs): void => {
  const listNamespace = volumeListNamespace ?? ALL_PROJECTS;

  const { preferencesMap, userPreferencesLoaded, userPreferencesMap } = usePreferencesData(
    cluster,
    listNamespace,
    instanceTypesAndPreferencesData.preferences,
  );

  useEffect(() => {
    if (!useBootSource || !guestOperatingSystem?.name) {
      return;
    }
    if (
      !bootableVolumesData.loaded ||
      !userPreferencesLoaded ||
      !instanceTypesAndPreferencesData.loaded
    ) {
      return;
    }

    const tableRows = getBootVolumeTableRowsForGuestOs(
      bootableVolumesData.bootableVolumes,
      guestOperatingSystem,
    );

    if (selectedTableRow && tableRows.some((row) => isSameTableRow(selectedTableRow, row))) {
      return;
    }

    const defaultRow = pickDefaultBootVolumeTableRow(tableRows, guestOperatingSystem);
    if (!defaultRow) return;

    const rowData = getBootableVolumeRowData({
      bootableVolume: defaultRow.volume,
      bootableVolumesData,
      preferencesMap,
      userPreferencesMap,
      volumeListNamespace: listNamespace,
    });

    onSelectBootableVolume({
      dvSource: rowData.dvSource,
      preferenceRef: defaultRow.preferenceRef,
      pvcSource: rowData.pvcSource,
      selectedVolume: defaultRow.volume,
      volumeSnapshotSource: rowData.volumeSnapshotSource ?? null,
    });
  }, [
    bootableVolumesData,
    guestOperatingSystem,
    instanceTypesAndPreferencesData,
    onSelectBootableVolume,
    preferencesMap,
    selectedTableRow,
    useBootSource,
    userPreferencesLoaded,
    userPreferencesMap,
    listNamespace,
  ]);
};

export default useAutoSelectBootVolumeRow;
