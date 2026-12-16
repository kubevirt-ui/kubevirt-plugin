import { useMemo } from 'react';
import { useWatch } from 'react-hook-form';

import { useCanListNamespaces } from '@kubevirt-utils/hooks/useCanListNamespaces';
import useInstanceTypesAndPreferences from '@kubevirt-utils/hooks/useInstanceTypesAndPreferences';
import useBootableVolumes from '@kubevirt-utils/resources/bootableresources/hooks/useBootableVolumes';
import { getValidNamespace } from '@kubevirt-utils/utils/utils';
import {
  createTableRowFromSelection,
  getEffectiveVolumeNamespace,
} from '@virtualmachines/wizard/components/BootableVolumeList/utils/utils';
import { useVMWizardForm } from '@virtualmachines/wizard/form/VMWizardFormProvider';
import {
  type BootVolumeTableRow,
  type UseBootableVolumesValues,
  type UseInstanceTypeAndPreferencesValues,
} from '@virtualmachines/wizard/utils/types';

import useAddBootableVolume, { type AddBootableVolume } from './useAddBootableVolume';
import useDefaultBootVolumeSelection from './useDefaultBootVolumeSelection';

type UseBootSourceBootVolumeStepArgs = {
  useBootSource: boolean;
};

type BootSourceBootVolumeStepData = {
  addBootableVolume: AddBootableVolume;
  bootableVolumesData: UseBootableVolumesValues;
  cluster?: string;
  effectiveNamespace?: string;
  guestOperatingSystem?: AddBootableVolume['lockedPreference'];
  instanceTypesAndPreferencesData: UseInstanceTypeAndPreferencesValues;
  selectedTableRow?: BootVolumeTableRow;
  volumeListNamespace?: string;
};

const useBootSourceBootVolumeStep = ({
  useBootSource,
}: UseBootSourceBootVolumeStepArgs): BootSourceBootVolumeStepData => {
  const canListAllNamespaces = useCanListNamespaces();
  const { control } = useVMWizardForm();

  const [
    cluster,
    project,
    volumeListNamespace,
    selectedBootableVolume,
    guestOperatingSystem,
    selectedPreference,
  ] = useWatch({
    control,
    name: [
      'deployment.cluster',
      'deployment.project',
      'instanceType.volumeNamespace',
      'instanceType.bootVolume.volume',
      'instanceType.guestOperatingSystem',
      'instanceType.preference',
    ],
  });

  const effectiveNamespace = getEffectiveVolumeNamespace(volumeListNamespace, canListAllNamespaces);
  const bootableVolumesData = useBootableVolumes(effectiveNamespace, cluster);
  const instanceTypesAndPreferencesData = useInstanceTypesAndPreferences(
    getValidNamespace(project),
    cluster,
  );
  const selectedTableRow = useMemo(
    () => createTableRowFromSelection(selectedBootableVolume, selectedPreference),
    [selectedBootableVolume, selectedPreference],
  );
  const addBootableVolume = useAddBootableVolume();

  useDefaultBootVolumeSelection({
    bootableVolumesData,
    cluster,
    guestOperatingSystem,
    instanceTypesAndPreferencesData,
    onSelectBootableVolume: addBootableVolume.onSelectBootableVolume,
    selectedTableRow,
    useBootSource,
    volumeListNamespace: effectiveNamespace,
  });

  return {
    addBootableVolume,
    bootableVolumesData,
    cluster,
    effectiveNamespace,
    guestOperatingSystem,
    instanceTypesAndPreferencesData,
    selectedTableRow,
    volumeListNamespace,
  };
};

export default useBootSourceBootVolumeStep;
