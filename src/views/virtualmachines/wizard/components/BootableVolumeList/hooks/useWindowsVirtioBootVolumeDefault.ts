import { useEffect, useRef } from 'react';

import type {
  V1beta1VirtualMachineClusterPreference,
  V1beta1VirtualMachinePreference,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type PreferenceOption } from '@kubevirt-utils/components/AddBootableVolumeModal/types';
import type { NamespacedResourceMap, ResourceMap } from '@kubevirt-utils/resources/shared/maps';
import { OS_NAME_TYPES } from '@kubevirt-utils/resources/template/utils/constants';
import {
  type BootVolumeTableRow,
  type OnSelectBootableVolume,
  type UseBootableVolumesValues,
} from '@virtualmachines/wizard/utils/types';

import { getBootableVolumeRowData } from '../utils/getBootableVolumeRowData';
import { getOsNameFromPreference, isSameTableRow } from '../utils/utils';

type UseWindowsVirtioBootVolumeDefaultArgs = {
  bootableVolumesData: UseBootableVolumesValues;
  guestOperatingSystem?: PreferenceOption;
  isVolumesLoaded: boolean;
  onSelectBootableVolume: OnSelectBootableVolume;
  preferencesMap: ResourceMap<V1beta1VirtualMachineClusterPreference>;
  selectedTableRow?: BootVolumeTableRow;
  tableRows: BootVolumeTableRow[];
  userPreferencesMap: NamespacedResourceMap<V1beta1VirtualMachinePreference>;
  volumeListNamespace: string;
};

const useWindowsVirtioBootVolumeDefault = ({
  bootableVolumesData,
  guestOperatingSystem,
  isVolumesLoaded,
  onSelectBootableVolume,
  preferencesMap,
  selectedTableRow,
  tableRows,
  userPreferencesMap,
  volumeListNamespace,
}: UseWindowsVirtioBootVolumeDefaultArgs): void => {
  const appliedGuestOsRef = useRef<string>();

  useEffect(() => {
    if (getOsNameFromPreference(guestOperatingSystem?.name) !== OS_NAME_TYPES.Windows) {
      appliedGuestOsRef.current = undefined;
      return;
    }

    const guestOsName = guestOperatingSystem?.name;
    if (!guestOsName || !isVolumesLoaded) return;

    const virtioRow = tableRows.find((row) => row.variant.toLowerCase() === 'virtio');
    if (!virtioRow) return;

    if (selectedTableRow && isSameTableRow(selectedTableRow, virtioRow)) {
      appliedGuestOsRef.current = guestOsName;
      return;
    }

    if (appliedGuestOsRef.current === guestOsName && selectedTableRow) return;

    const rowData = getBootableVolumeRowData({
      bootableVolume: virtioRow.volume,
      bootableVolumesData,
      preferencesMap,
      userPreferencesMap,
      volumeListNamespace,
    });

    appliedGuestOsRef.current = guestOsName;
    onSelectBootableVolume({
      dvSource: rowData.dvSource,
      preferenceRef: virtioRow.preferenceRef,
      pvcSource: rowData.pvcSource,
      selectedVolume: virtioRow.volume,
      volumeSnapshotSource: rowData.volumeSnapshotSource ?? null,
    });
  }, [
    bootableVolumesData,
    guestOperatingSystem,
    isVolumesLoaded,
    onSelectBootableVolume,
    preferencesMap,
    selectedTableRow,
    tableRows,
    userPreferencesMap,
    volumeListNamespace,
  ]);
};

export default useWindowsVirtioBootVolumeDefault;
