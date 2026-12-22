import { type V1Volume } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getDataVolumeName } from '@kubevirt-utils/resources/vm/utils/disk/selectors';

import { getResourceName } from './getResourceName';

// A DataVolume-backed volume is identified by its DataVolume name, which is stable across the
// volume name changing; any other volume is identified by its own name.
export const getVolumeReconciliationKey = (volume: V1Volume): string =>
  getDataVolumeName(volume) || getResourceName(volume);
