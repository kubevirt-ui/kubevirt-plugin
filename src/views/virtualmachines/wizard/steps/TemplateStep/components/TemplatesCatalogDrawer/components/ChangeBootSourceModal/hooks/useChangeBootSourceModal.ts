import { useEffect, useState } from 'react';
import { useWatch } from 'react-hook-form';

import { logTemplateFlowEvent } from '@kubevirt-utils/extensions/telemetry/telemetry';
import { BOOTABLE_VOLUME_SELECTED } from '@kubevirt-utils/extensions/telemetry/utils/constants';
import { ALL_PROJECTS } from '@kubevirt-utils/hooks/constants';
import { useCanListNamespaces } from '@kubevirt-utils/hooks/useCanListNamespaces';
import useInstanceTypesAndPreferences from '@kubevirt-utils/hooks/useInstanceTypesAndPreferences';
import useBootableVolumes from '@kubevirt-utils/resources/bootableresources/hooks/useBootableVolumes';
import useCanCreateBootableVolume from '@kubevirt-utils/resources/bootableresources/hooks/useCanCreateBootableVolume';
import { type BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getEffectiveVolumeNamespace } from '@virtualmachines/wizard/components/BootableVolumeList/utils/utils';
import { useVMWizardForm } from '@virtualmachines/wizard/form/VMWizardFormProvider';
import { useVMWizardState } from '@virtualmachines/wizard/state/useVMWizardState';
import { useDrawerContext } from '@virtualmachines/wizard/steps/TemplateStep/components/TemplatesCatalogDrawer/hooks/useDrawerContext';
import {
  type OnSelectBootableVolume,
  type PreferenceRef,
} from '@virtualmachines/wizard/utils/types';

import {
  type ChangeBootSourceModalProps,
  type UseChangeBootSourceModalValues,
} from '../utils/types';
import { buildBootSourceOverride, getChangeBootSourcePreferenceData } from '../utils/utils';

type UseChangeBootSourceModal = (
  props: ChangeBootSourceModalProps,
) => UseChangeBootSourceModalValues;

type BootableVolumeSelection = {
  preference?: PreferenceRef;
  volume: BootableVolume;
};

const useChangeBootSourceModal: UseChangeBootSourceModal = ({ isOpen, onClose, vm }) => {
  const { control, getValues, setValue } = useVMWizardForm();
  const { invalidateTemplateGeneration } = useVMWizardState();
  const { template } = useDrawerContext();
  const canListAllNamespaces = useCanListNamespaces();

  const [cluster, project] = useWatch({
    control,
    name: ['deployment.cluster', 'deployment.project'],
  });

  const [volumeListNamespace, setVolumeListNamespace] = useState('');
  const [selection, setSelection] = useState<BootableVolumeSelection | null>(null);
  const selectedBootableVolume = selection?.volume;
  const selectedPreference = selection?.preference;

  // Reset the pending selection each time the modal opens
  useEffect(() => {
    if (isOpen) {
      setSelection(null);
    }
  }, [isOpen]);

  const effectiveNamespace = getEffectiveVolumeNamespace(volumeListNamespace, canListAllNamespaces);
  const bootableVolumesData = useBootableVolumes(effectiveNamespace, cluster);
  const instanceTypesAndPreferencesData = useInstanceTypesAndPreferences(
    effectiveNamespace,
    cluster,
  );

  const { canCreateDS, canCreatePVC } = useCanCreateBootableVolume(project);
  const canCreate = canCreateDS || canCreatePVC;

  const { lockedPreference, preferenceName } = getChangeBootSourcePreferenceData(
    vm,
    template,
    instanceTypesAndPreferencesData.preferences,
  );

  const applyBootSourceOverride = (volume: BootableVolume): void => {
    setValue('template.bootSourceOverride', buildBootSourceOverride(volume));
    // Force reprocessing so the override applies even if the template was already processed.
    invalidateTemplateGeneration();
  };

  const onConfirm = (): void => {
    if (!selectedBootableVolume) return;

    applyBootSourceOverride(selectedBootableVolume);
    onClose();
  };

  const onSelectBootableVolume: OnSelectBootableVolume = (args) => {
    setSelection({ preference: args.preferenceRef, volume: args.selectedVolume });
    logTemplateFlowEvent(BOOTABLE_VOLUME_SELECTED, template, {
      selectedBootableVolume: getName(args.selectedVolume),
    });
  };

  // Uploads close the add-volume wizard immediately and finish in the background, so
  // this can fire long after the user has moved on. Apply the override and reflect the
  // new volume as the selection so the list and Confirm button match the committed
  // state — but don't close this modal out from under them.
  const onCreateVolume = (volume: BootableVolume): void => {
    applyBootSourceOverride(volume);
    setSelection({ volume });
  };

  const onDeleteVolume = (volume: BootableVolume): void => {
    const isCurrentCluster = cluster === getValues('deployment.cluster');

    if (!isCurrentCluster) return;

    const deletedSource = buildBootSourceOverride(volume);

    setSelection((current) => {
      if (!current) {
        return null;
      }

      const isSameName = getName(current.volume) === deletedSource.name;
      const isSameNamespace = getNamespace(current.volume) === deletedSource.namespace;

      if (isSameName && isSameNamespace) {
        return null;
      }

      return current;
    });

    const bootSourceOverride = getValues('template.bootSourceOverride');

    if (
      bootSourceOverride?.name === deletedSource.name &&
      bootSourceOverride.namespace === deletedSource.namespace
    ) {
      setValue('template.bootSourceOverride', null);
      invalidateTemplateGeneration();
    }
  };

  const addVolumeNamespace =
    volumeListNamespace && volumeListNamespace !== ALL_PROJECTS
      ? volumeListNamespace
      : project || undefined;

  return {
    addVolumeNamespace,
    bootableVolumesData,
    canCreate,
    cluster,
    instanceTypesAndPreferencesData,
    lockedPreference,
    onConfirm,
    onCreateVolume,
    onDeleteVolume,
    onSelectBootableVolume,
    preferenceName,
    selectedBootableVolume,
    selectedPreference,
    setVolumeListNamespace,
    volumeListNamespace,
  };
};

export default useChangeBootSourceModal;
