import { type TFunction } from 'i18next';

import { VirtualMachineModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  isExcludedValue,
  stripExclusionPrefix,
} from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/utils';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { getCluster } from '@multicluster/helpers/selectors';
import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

// Fleet overview scope comes from URL ?cluster= (toolbar excludes use a leading !), not only the route cluster, so include/exclude must match the VM list filter.
const vmMatchesToolbarClusterSelection = (
  vmClusterName: string | undefined,
  clusterFilterValues: string[],
): boolean => {
  const clusterNamesToInclude = clusterFilterValues.filter((value) => !isExcludedValue(value));
  const clusterNamesToExclude = clusterFilterValues
    .filter(isExcludedValue)
    .map(stripExclusionPrefix);

  const isOnIncludedCluster =
    isEmpty(clusterNamesToInclude) || clusterNamesToInclude.includes(vmClusterName);
  const isNotOnExcludedCluster =
    isEmpty(clusterNamesToExclude) || !clusterNamesToExclude.includes(vmClusterName);

  return isOnIncludedCluster && isNotOnExcludedCluster;
};

export const filterVMsByClusterAndNamespace = (
  vms: V1VirtualMachine[],
  namespace?: string,
  cluster?: string,
  clusters?: string[],
): V1VirtualMachine[] =>
  (vms ?? []).filter((vm) => {
    if (!vm) return false;
    const vmNamespace = getNamespace(vm);
    const vmCluster = getCluster(vm);

    const clusterFilterValues = cluster ? [cluster] : (clusters ?? []);
    if (
      !isEmpty(clusterFilterValues) &&
      !vmMatchesToolbarClusterSelection(vmCluster, clusterFilterValues)
    ) {
      return false;
    }

    if (namespace && namespace !== vmNamespace) return false;

    return true;
  });

export const getClustersWithVMsCount = (vms: V1VirtualMachine[]): number =>
  new Set(vms.map((vm) => getCluster(vm)).filter(Boolean)).size;

export const getNamespacesWithVMsCount = (
  vms: V1VirtualMachine[],
  isAllClustersPage: boolean,
): number => {
  if (isAllClustersPage) {
    return new Set(vms.map((vm) => `${getCluster(vm)}/${getNamespace(vm)}`)).size;
  }

  return new Set(vms.map((vm) => getNamespace(vm))).size;
};

export const getDisabledCreateVMTooltip = (t: TFunction, isInAllNamespaces: boolean): string => {
  if (isInAllNamespaces) {
    return t(
      'To create a VM, select a project where you have create permissions, or create a new project',
    );
  }
  return t(
    'You don’t have permission to create a VM in this project. Switch to another project or create a new one',
  );
};

export const getVmCreateFleetAccessReview = (
  cluster?: string,
): FleetAccessReviewResourceAttributes => ({
  cluster,
  group: VirtualMachineModel.apiGroup,
  resource: VirtualMachineModel.plural,
  verb: 'create',
});

export const getCanCreateVMFleetAccessReview = (
  namespace: string,
  cluster?: string,
): FleetAccessReviewResourceAttributes => ({
  ...getVmCreateFleetAccessReview(cluster),
  namespace,
});
