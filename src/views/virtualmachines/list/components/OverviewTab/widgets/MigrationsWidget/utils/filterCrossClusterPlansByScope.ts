import { type V1beta1Plan } from '@forklift-ui/types';
import {
  getSourceProviderName,
  getTargetProviderName,
} from '@kubevirt-utils/resources/plan/selectors';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { getClusterFromProvider } from '@multicluster/components/CrossClusterMigration/providerUtils';

const getPlanClusterNames = (plan: V1beta1Plan): string[] => {
  const clusters = [
    getClusterFromProvider(getSourceProviderName(plan) ?? ''),
    getClusterFromProvider(getTargetProviderName(plan) ?? ''),
  ];

  return clusters.filter(Boolean);
};

export const isCrossClusterPlanInScope = (
  plan: V1beta1Plan,
  scopeClusters: string[] | undefined,
): boolean => {
  if (isEmpty(scopeClusters)) {
    return true;
  }

  const scopeSet = new Set(scopeClusters);
  return getPlanClusterNames(plan).some((clusterName) => scopeSet.has(clusterName));
};

export const filterCrossClusterPlansByScope = (
  plans: V1beta1Plan[],
  scopeClusters: string[] | undefined,
): V1beta1Plan[] => {
  if (isEmpty(scopeClusters)) {
    return plans ?? [];
  }

  return (plans ?? []).filter((plan) => isCrossClusterPlanInScope(plan, scopeClusters));
};
