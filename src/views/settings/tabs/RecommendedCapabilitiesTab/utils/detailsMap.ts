import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import type { OperatorGroupKind, SubscriptionKind } from '@kubevirt-utils/types/olmCatalog';

import { type UseOperatorResourcesReturn } from '../hooks/useOperatorResources/utils/types';
import { RED_HAT } from './constants';
import { computeInstallState } from './installState';
import { RECOMMENDED_OPERATOR_PACKAGE_NAMES } from './operatorNames';
import {
  clusterServiceVersionFor,
  getOperatorHubURL,
  getPackageUID,
  getSubscriptionInstalledCSV,
} from './operatorResolution';
import {
  InstallState,
  type RecommendedCapabilityDetailsMap,
  type RecommendedCapabilityOperatorDetails,
} from './types';

const findSubscriptionByPackageName = (
  allSubscriptions: SubscriptionKind[],
  allGroups: OperatorGroupKind[],
  packageName: string,
): SubscriptionKind | undefined =>
  allSubscriptions.find(
    (sub) =>
      sub.spec.name === packageName &&
      allGroups.some((operatorGroup) => getNamespace(operatorGroup) === getNamespace(sub)),
  );

export const buildRecommendedDetailsMap = (
  clusterServiceVersions: UseOperatorResourcesReturn['clusterServiceVersions'],
  filteredPackageManifests: UseOperatorResourcesReturn['filteredPackageManifests'],
  operatorGroups: UseOperatorResourcesReturn['operatorGroups'],
  operatorResourcesLoaded: UseOperatorResourcesReturn['operatorResourcesLoaded'],
  subscriptions: UseOperatorResourcesReturn['subscriptions'],
  namespace: string,
): RecommendedCapabilityDetailsMap => {
  const resolveInstallState = (packageName: string): InstallState => {
    if (!operatorResourcesLoaded) return InstallState.NOT_INSTALLED;
    const subscription = findSubscriptionByPackageName(subscriptions, operatorGroups, packageName);
    const csvName = getSubscriptionInstalledCSV(subscription) ?? subscription?.status?.currentCSV;
    const csv = clusterServiceVersionFor(clusterServiceVersions, csvName);
    return computeInstallState(csv, subscription);
  };

  const detailsMap = filteredPackageManifests.reduce<RecommendedCapabilityDetailsMap>(
    (map, pkg) => {
      const packageName = getName(pkg);
      if (packageName in map) return map;

      map[packageName] = {
        installState: resolveInstallState(packageName),
        isRedHatProvided: pkg.status?.provider?.name?.includes(RED_HAT) ?? false,
        operatorHubURL: getOperatorHubURL(getPackageUID(pkg), namespace),
      };
      return map;
    },
    {},
  );

  const missingOperators = RECOMMENDED_OPERATOR_PACKAGE_NAMES.filter((name) => !detailsMap[name]);

  const missingOperatorsMap = Object.fromEntries(
    missingOperators.map((name) => [
      name,
      {
        installState: resolveInstallState(name),
        isRedHatProvided: false,
        operatorHubURL: undefined,
      } as RecommendedCapabilityOperatorDetails,
    ]),
  );

  return {
    ...missingOperatorsMap,
    ...detailsMap,
  };
};
