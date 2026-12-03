import { type UseFormGetValues, type UseFormSetValue } from 'react-hook-form';
import { type TFunction } from 'i18next';

import { getInstanceTypeFromVolume } from '@kubevirt-utils/components/AddBootableVolumeModal/utils';
import { DEFAULT_DISK_SIZE } from '@kubevirt-utils/components/DiskModal/utils/constants';
import {
  DEFAULT_PREFERENCE_KIND_LABEL,
  DEFAULT_PREFERENCE_LABEL,
} from '@kubevirt-utils/constants/instancetypes-and-preferences';
import { cancelAllWizardPendingUploads } from '@kubevirt-utils/hooks/useInFlightToast/cancel/cancelPendingVmUploads';
import { isBootableVolumeUploadKey } from '@kubevirt-utils/hooks/useInFlightToast/keys/uploadKeys';
import { detectBootableVolumeIsIso } from '@kubevirt-utils/resources/bootableresources/isoHelpers';
import { getDiskSize } from '@kubevirt-utils/resources/bootableresources/selectors';
import { getLabel } from '@kubevirt-utils/resources/shared/metadata';
import CloneIcon from '@virtualmachines/wizard/steps/DeploymentDetailsStep/components/CreationMethodTileGroup/components/CreationMethodTile/components/CloneIcon';
import { InstanceTypeIcon } from '@virtualmachines/wizard/steps/DeploymentDetailsStep/components/CreationMethodTileGroup/components/CreationMethodTile/components/InstanceTypeIcon';
import TemplateIcon from '@virtualmachines/wizard/steps/DeploymentDetailsStep/components/CreationMethodTileGroup/components/CreationMethodTile/components/TemplateIcon';
import { VMCreationMethod } from '@virtualmachines/wizard/utils/constants';

import { type VMWizardFormValues } from '../form/types';
import {
  type ApplySelectedBootableVolumeToForm,
  type VMCreationMethodCardDetails,
  type VMCreationMethodConfig,
} from './types';

export const getDiskSizeForIsoSelection = (
  isIso: boolean,
  sourceDiskSize?: string,
): string | undefined => (isIso ? DEFAULT_DISK_SIZE : sourceDiskSize);

const VM_CREATION_METHOD_MAPPER: Record<VMCreationMethod, VMCreationMethodConfig> = {
  [VMCreationMethod.CLONE]: {
    cardDetails: (t) => ({
      description: t('Create a copy of an existing VirtualMachine.'),
      IconComponent: CloneIcon,
      label: t('Clone existing VirtualMachine'),
    }),
  },
  [VMCreationMethod.INSTANCE_TYPE]: {
    cardDetails: (t) => ({
      description: t(
        'Create a new VM by selecting an operating system and the right performance for your workload.',
      ),
      IconComponent: InstanceTypeIcon,
      label: t('Custom configuration (default)'),
    }),
  },
  [VMCreationMethod.TEMPLATE]: {
    cardDetails: (t) => ({
      description: t(
        'Create a pre-configured VM using standardized images. This option requires an existing template.',
      ),
      IconComponent: TemplateIcon,
      label: t('Create from Template'),
    }),
  },
};

export const getVMCreationMethodDetails = (
  creationMethod: VMCreationMethod,
  t: TFunction,
): VMCreationMethodCardDetails => VM_CREATION_METHOD_MAPPER[creationMethod].cardDetails(t);

export const isCloneCreationMethod = (creationMethod: VMCreationMethod): boolean =>
  creationMethod === VMCreationMethod.CLONE;
export const isTemplateCreationMethod = (creationMethod: VMCreationMethod): boolean =>
  creationMethod === VMCreationMethod.TEMPLATE;
export const isInstanceTypeCreationMethod = (creationMethod: VMCreationMethod): boolean =>
  creationMethod === VMCreationMethod.INSTANCE_TYPE;

export const applySelectedBootableVolumeToForm = ({
  dvSource,
  familiesLoaded,
  isFamilyVisible,
  preferenceRef,
  pvcSource,
  selectedVolume,
  setValue,
  volumeSnapshotSource,
}: ApplySelectedBootableVolumeToForm): void => {
  const name = getInstanceTypeFromVolume(selectedVolume) ?? '';
  const [series = '', size = ''] = name.split('.');
  const volumeHasInstanceType = Boolean(series && size);
  const familyAvailabilityReady = familiesLoaded !== false;
  const volumeFamilyIsAvailable = isFamilyVisible ? isFamilyVisible(series) : true;
  const shouldApplyComputeFromVolume =
    volumeHasInstanceType && familyAvailabilityReady && volumeFamilyIsAvailable;
  const isIso = detectBootableVolumeIsIso(selectedVolume);
  const sourceDiskSize = getDiskSize(dvSource, pvcSource, volumeSnapshotSource);

  setValue(
    'instanceType.bootVolume',
    {
      dataVolumeSource: dvSource,
      diskSize: getDiskSizeForIsoSelection(isIso, sourceDiskSize),
      isIso,
      persistentVolumeClaimSource: pvcSource,
      volume: selectedVolume,
      volumeSnapshotSource,
    },
    { shouldValidate: true },
  );
  setValue(
    'instanceType.compute',
    shouldApplyComputeFromVolume ? { name, series, size, type: 'redhat' } : null,
    { shouldValidate: true },
  );

  const preferenceName = preferenceRef?.name ?? getLabel(selectedVolume, DEFAULT_PREFERENCE_LABEL);
  const preferenceKind =
    preferenceRef?.kind ?? getLabel(selectedVolume, DEFAULT_PREFERENCE_KIND_LABEL);
  setValue(
    'instanceType.preference',
    preferenceName ? { kind: preferenceKind, name: preferenceName } : null,
    { shouldValidate: true },
  );
};

export const resetBootableVolumeFields = (setValue: UseFormSetValue<VMWizardFormValues>): void => {
  setValue('instanceType.bootVolume', null, { shouldValidate: true });
  setValue('instanceType.compute', null, { shouldValidate: true });
  setValue('instanceType.preference', null, { shouldValidate: true });
};

export const clearVMPendingUploads = (
  getValues: UseFormGetValues<VMWizardFormValues>,
  setValue: UseFormSetValue<VMWizardFormValues>,
): void => {
  const uploadKeys = getValues('customization.pendingUploadKeys');

  setValue('customization.pendingUploadKeys', []);
  cancelAllWizardPendingUploads(uploadKeys);
};

export const trackWizardPendingUploadKey = (
  getValues: UseFormGetValues<VMWizardFormValues>,
  setValue: UseFormSetValue<VMWizardFormValues>,
  uploadKey: string,
): void => {
  const keys = getValues('customization.pendingUploadKeys');

  if (uploadKey && !keys.includes(uploadKey)) {
    setValue('customization.pendingUploadKeys', [...keys, uploadKey]);
  }
};

export const clearWizardDraftPendingUploads = (
  getValues: UseFormGetValues<VMWizardFormValues>,
  setValue: UseFormSetValue<VMWizardFormValues>,
): void => {
  const uploadKeys = getValues('customization.pendingUploadKeys');

  setValue('customization.pendingUploadKeys', uploadKeys.filter(isBootableVolumeUploadKey));
  cancelAllWizardPendingUploads(uploadKeys.filter((key) => !isBootableVolumeUploadKey(key)));
};
