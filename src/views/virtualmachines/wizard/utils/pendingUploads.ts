import type { UseFormGetValues, UseFormSetValue } from 'react-hook-form';

import { ARCHITECTURES } from '@kubevirt-utils/constants/constants';
import { getBootableVolumeUploadKey } from '@kubevirt-utils/hooks/useInFlightToast/keys/uploadKeys';
import type { BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getArchitecture } from '@kubevirt-utils/utils/architecture';

import type { VMWizardFormValues } from '../form/types';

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
  const keys = getValues('customization.pendingUploadKeys');
  const keysToRelease = getUploadKeysForVolumeVariants(volume, cluster);
  const remainingKeys = keys.filter((key) => !keysToRelease.has(key));

  if (remainingKeys.length !== keys.length) {
    setValue('customization.pendingUploadKeys', remainingKeys);
  }
};
