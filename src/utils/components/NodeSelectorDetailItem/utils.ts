import type { V1VirtualMachineInstanceSpec } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';

/**
 * Get node selectors presentation
 * @date 3/14/2022 - 1:02:01 PM
 *
 * @param {V1VirtualMachineInstanceSpec['nodeSelector']} nodeSelector - node selectors
 * @returns {string}
 */
export const getNodeSelectorLabel = (
  nodeSelector: V1VirtualMachineInstanceSpec['nodeSelector'],
): string | undefined =>
  isEmpty(nodeSelector)
    ? undefined
    : Object.entries(nodeSelector ?? {})
        .map(([key, value]) => `${key}=${value}`)
        .join(', ');
