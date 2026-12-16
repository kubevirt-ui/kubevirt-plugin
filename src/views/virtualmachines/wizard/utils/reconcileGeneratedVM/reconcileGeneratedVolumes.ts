import { type V1VirtualMachine, type V1Volume } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors';

import { getResourceName } from './getResourceName';
import { getVolumeReconciliationKey } from './getVolumeReconciliationKey';
import { reconcileGeneratedCollection } from './reconcileGeneratedCollection';

export const reconcileGeneratedVolumes = (
  previousGeneratedVM: V1VirtualMachine,
  customizedVM: V1VirtualMachine,
  nextGeneratedVM: V1VirtualMachine,
): V1Volume[] | undefined => {
  const previousGenerated = getVolumes(previousGeneratedVM);
  const customized = getVolumes(customizedVM);
  const nextGenerated = getVolumes(nextGeneratedVM);

  if (!previousGenerated || !customized || !nextGenerated) return customized;
  if (previousGenerated.length !== nextGenerated.length) return customized;

  // A renamed generated volume must not take the name of a user volume (volume names are unique).
  const collisionSafeNextGenerated = nextGenerated.map((nextVolume, generatedIndex) => {
    const previousVolume = previousGenerated[generatedIndex];
    const previousKey = getVolumeReconciliationKey(previousVolume);
    if (!previousKey) return nextVolume;

    const customizedIndex = customized.findIndex(
      (volume) => getVolumeReconciliationKey(volume) === previousKey,
    );

    if (customizedIndex < 0) return nextVolume;

    const nextVolumeName = getResourceName(nextVolume);
    const hasVolumeNameCollision =
      nextVolumeName !== getResourceName(customized[customizedIndex]) &&
      customized.some(
        (volume, volumeIndex) =>
          volumeIndex !== customizedIndex && getResourceName(volume) === nextVolumeName,
      );

    return hasVolumeNameCollision
      ? { ...nextVolume, name: getResourceName(previousVolume) }
      : nextVolume;
  });

  return reconcileGeneratedCollection(
    previousGenerated,
    customized,
    collisionSafeNextGenerated,
    getVolumeReconciliationKey,
  );
};
