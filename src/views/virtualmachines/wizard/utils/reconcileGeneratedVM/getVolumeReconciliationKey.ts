import { type V1Volume } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getDataVolumeName } from '@kubevirt-utils/resources/vm/utils/disk/selectors';

import { getResourceName } from './getResourceName';

export const getVolumeReconciliationKey = (volume: V1Volume): string => {
  const dataVolumeName = getDataVolumeName(volume);

  return dataVolumeName ? `dataVolume:${dataVolumeName}` : `volume:${getResourceName(volume)}`;
};
