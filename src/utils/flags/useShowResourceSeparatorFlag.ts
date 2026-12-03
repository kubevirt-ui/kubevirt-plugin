/**
 * Early MF flag expose: keep this module free of shared barrels and cross-expose imports.
 * Side effects that need heavy deps must use dynamic import() only.
 */
import { useCanListNamespaces } from '@kubevirt-utils/hooks/useCanListNamespaces';
import { type SetFeatureFlag, useFlag } from '@openshift-console/dynamic-plugin-sdk';

import {
  FLAG_KUBEVIRT_INSTANCETYPES,
  FLAG_NMSTATE_DYNAMIC,
  FLAG_SHOW_RESOURCE_SEPARATOR,
} from './consts';

/**
 * Drives the separator after the InstanceTypes + Virtual machine networks nav group.
 * It must mirror flag gates of these nav items: InstanceTypes (KUBEVIRT_INSTANCETYPES) and Virtual machine networks (CAN_LIST_NS && NMSTATE_DYNAMIC).
 * The separator is shown when at least one of the nav items renders.
 */
export const useShowResourceSeparatorFlag = (setFeatureFlag: SetFeatureFlag): void => {
  const showInstanceTypes = useFlag(FLAG_KUBEVIRT_INSTANCETYPES);
  const canListNamespaces = useCanListNamespaces();
  const hasNMStatePlugin = useFlag(FLAG_NMSTATE_DYNAMIC);

  const showVMNetworks = canListNamespaces && hasNMStatePlugin;

  setFeatureFlag(FLAG_SHOW_RESOURCE_SEPARATOR, showInstanceTypes || showVMNetworks);
};
