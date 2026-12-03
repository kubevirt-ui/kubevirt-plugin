/**
 * Early MF flag expose: keep this module free of shared barrels and cross-expose imports.
 * Side effects that need heavy deps must use dynamic import() only.
 */
import { type SetFeatureFlag } from '@openshift-console/dynamic-plugin-sdk';

import { FLAG_KUBEVIRT_DYNAMIC } from './consts';

export const enableKubevirtDynamicFlag = (setFeatureFlag: SetFeatureFlag): void => {
  setFeatureFlag(FLAG_KUBEVIRT_DYNAMIC, true);
};
