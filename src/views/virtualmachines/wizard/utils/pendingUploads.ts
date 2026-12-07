import type { UseFormGetValues, UseFormSetValue } from 'react-hook-form';

import { ARCHITECTURES } from '@kubevirt-utils/constants/constants';
import { UPLOAD_PROGRESS_STATUS } from '@kubevirt-utils/hooks/useInFlightToast/constants';
import { useInFlightToastStore } from '@kubevirt-utils/hooks/useInFlightToast/inFlightToastStore';
import {
  getBootableVolumeUploadKey,
  isBootableVolumeUploadKey,
} from '@kubevirt-utils/hooks/useInFlightToast/keys/uploadKeys';
import type { BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getArchitecture } from '@kubevirt-utils/utils/architecture';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';

import type { VMWizardFormValues } from '../form/types';

export type WizardBootableVolumeUploadKeys = {
  activeKeys: string[];
  trackedKeys: string[];
};

type UploadsData = ReturnType<typeof useInFlightToastStore.getState>['uploads']['data'];

export const selectWizardBootableVolumeUploadKeys = (
  pendingUploadKeys: string[],
  uploadsData: UploadsData,
): WizardBootableVolumeUploadKeys => {
  const trackedKeys = pendingUploadKeys.filter(isBootableVolumeUploadKey);
  const activeKeys = trackedKeys.filter(
    (uploadKey) =>
      uploadsData[uploadKey]?.progressToastState.status === UPLOAD_PROGRESS_STATUS.UPLOADING,
  );

  return { activeKeys, trackedKeys };
};

export const getWizardBootableVolumeUploadKeys = (
  getValues: UseFormGetValues<VMWizardFormValues>,
): WizardBootableVolumeUploadKeys =>
  selectWizardBootableVolumeUploadKeys(
    getValues('customization.pendingUploadKeys'),
    useInFlightToastStore.getState().uploads.data,
  );

export const untrackWizardUploadKeys = (
  getValues: UseFormGetValues<VMWizardFormValues>,
  setValue: UseFormSetValue<VMWizardFormValues>,
  uploadKeys: string[],
): void => {
  if (isEmpty(uploadKeys)) {
    return;
  }

  const keysToRelease = new Set(uploadKeys);
  const currentKeys = getValues('customization.pendingUploadKeys');
  const remainingKeys = currentKeys.filter((uploadKey) => !keysToRelease.has(uploadKey));

  if (remainingKeys.length !== currentKeys.length) {
    setValue('customization.pendingUploadKeys', remainingKeys);
  }
};

export const cancelWizardUploadKeys = async (uploadKeys: string[]): Promise<void> =>
  useInFlightToastStore.getState().uploads.actions.cancelWizardPendingUploads(uploadKeys);

export const clearDeletedBootableVolumeSelection = (
  getValues: UseFormGetValues<VMWizardFormValues>,
  setValue: UseFormSetValue<VMWizardFormValues>,
  deletedVolume: BootableVolume,
): void => {
  const selectedVolume = getValues('instanceType.bootVolume.volume');

  if (
    getName(selectedVolume) === getName(deletedVolume) &&
    getNamespace(selectedVolume) === getNamespace(deletedVolume)
  ) {
    setValue('instanceType.bootVolume', null, { shouldValidate: true });
  }
};

const getUploadKeysForVolumeVariants = (volume: BootableVolume, cluster: string): Set<string> => {
  const architecture = getArchitecture(volume);
  const name = getName(volume);
  const namespace = getNamespace(volume);
  const selectedUploadKey = getBootableVolumeUploadKey(namespace, name, cluster);
  const architectureSuffix = architecture ? `-${architecture}` : '';

  if (!architectureSuffix || !name.endsWith(architectureSuffix)) {
    return new Set([selectedUploadKey]);
  }

  const baseName = name.slice(0, -architectureSuffix.length);

  return new Set([
    selectedUploadKey,
    ...Object.values(ARCHITECTURES).map((variantArchitecture) =>
      getBootableVolumeUploadKey(namespace, `${baseName}-${variantArchitecture}`, cluster),
    ),
  ]);
};

export const releaseWizardPendingUploadsForVolume = (
  getValues: UseFormGetValues<VMWizardFormValues>,
  setValue: UseFormSetValue<VMWizardFormValues>,
  volume: BootableVolume,
  cluster: string,
): void => {
  const uploadKeys = [...getUploadKeysForVolumeVariants(volume, cluster)];
  untrackWizardUploadKeys(getValues, setValue, uploadKeys);
};
