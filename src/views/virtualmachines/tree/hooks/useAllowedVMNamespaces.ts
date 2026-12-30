import { VirtualMachineModel } from '@kubevirt-ui-ext/kubevirt-api/console';

import { useAllowedNamespacesForResource } from './useAllowedNamespacesForResource';

type UseAllowedVMNamespaces = {
  allowedNamespaces: string[];
  loading: boolean;
};

/**
 * Filters visible projects to namespaces where the user can list VirtualMachines.
 */
export const useAllowedVMNamespaces = (
  enabled: boolean,
  projectNames: string[],
): UseAllowedVMNamespaces =>
  useAllowedNamespacesForResource(enabled, projectNames, {
    group: VirtualMachineModel.apiGroup,
    resource: VirtualMachineModel.plural,
  });
