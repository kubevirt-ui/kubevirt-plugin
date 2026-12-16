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
import type { UseInstanceTypeAndPreferencesValues } from '@virtualmachines/wizard/utils/types';
import {
  type BootVolumeTableRow,
  type OnSelectBootableVolume,
  type UseBootableVolumesValues,
} from '@virtualmachines/wizard/utils/types';

type UseDefaultBootVolumeSelectionArgs = {
  bootableVolumesData?: UseBootableVolumesValues;
  cluster?: string;
  guestOperatingSystem?: PreferenceOption;
  instanceTypesAndPreferencesData?: UseInstanceTypeAndPreferencesValues;
  onSelectBootableVolume: OnSelectBootableVolume;
  selectedTableRow?: BootVolumeTableRow;
  useBootSource: boolean;
  volumeListNamespace?: string;
};

const useDefaultBootVolumeSelection = ({
  bootableVolumesData,
  cluster,
  guestOperatingSystem,
  instanceTypesAndPreferencesData,
  onSelectBootableVolume,
  selectedTableRow,
  useBootSource,
  volumeListNamespace,
}: UseDefaultBootVolumeSelectionArgs): void => {
  const listNamespace = volumeListNamespace ?? ALL_PROJECTS;

  const { preferencesMap, userPreferencesLoaded, userPreferencesMap } = usePreferencesData(
    cluster,
    listNamespace,
    instanceTypesAndPreferencesData?.preferences ?? [],
  );

  useEffect(() => {
    if (
      !useBootSource ||
      !guestOperatingSystem?.name ||
      !bootableVolumesData ||
      !instanceTypesAndPreferencesData
    ) {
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

export default useDefaultBootVolumeSelection;
