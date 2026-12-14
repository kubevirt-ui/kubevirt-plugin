import { type V1VirtualMachine, type V1Volume } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getDataVolumeName } from '@kubevirt-utils/resources/vm/utils/disk/selectors';
import { getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors';

import { getResourceName } from './getResourceName';
import { getVolumeReconciliationKey } from './getVolumeReconciliationKey';
import {
  type GeneratedCollectionReconciliation,
  reconcileGeneratedCollection,
  type ResourceReconciliationKeys,
} from './reconcileGeneratedCollection';

const getVolumeReconciliationKeys = (volume: V1Volume): ResourceReconciliationKeys => ({
  fallback: `volume:${getResourceName(volume)}`,
  primary: getVolumeReconciliationKey(volume),
});

export const reconcileGeneratedVolumes = (
  previousGeneratedVM: V1VirtualMachine,
  customizedVM: V1VirtualMachine,
  nextGeneratedVM: V1VirtualMachine,
): GeneratedCollectionReconciliation<V1Volume> => {
  const previousGenerated = getVolumes(previousGeneratedVM);
  const customized = getVolumes(customizedVM);
  const nextGenerated = getVolumes(nextGeneratedVM);

  return reconcileGeneratedCollection(
    previousGenerated,
    customized,
    nextGenerated,
    getVolumeReconciliationKeys,
    (previousVolume, nextVolume, collisions) => {
      const reconciledVolume = {
        ...nextVolume,
        name: collisions.fallback ? getResourceName(previousVolume) : nextVolume.name,
      };

      if (collisions.primary && nextVolume.dataVolume) {
        reconciledVolume.dataVolume = {
          ...nextVolume.dataVolume,
          name: getDataVolumeName(previousVolume),
        };
      }

      return reconciledVolume;
    },
  );
};
