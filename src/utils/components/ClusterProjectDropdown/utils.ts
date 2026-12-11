import { type TFunction } from 'i18next';

import type { DropdownConfig } from '@kubevirt-utils/components/ClusterProjectDropdown/Dropdown/types';
import { ALL_PROJECTS } from '@kubevirt-utils/hooks/constants';
import { isSystemNamespace } from '@kubevirt-utils/resources/namespace/helper';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import { isDNS1123Label } from '@kubevirt-utils/utils/validation';
import { getCluster } from '@multicluster/helpers/selectors';
import type { K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { type FleetAccessReviewResourceAttributes } from '@stolostron/multicluster-sdk';

export const extractName = (resource: K8sResourceCommon): string => getName(resource);

export const isUserProject = (project: K8sResourceCommon): boolean =>
  !isSystemNamespace(getName(project) ?? '');

export const identity = <T>(value: T): T => value;

export const getVisibleNamespaces = (
  namespacesWithCreated: K8sResourceCommon[] | null,
  onlyUserProjects: boolean,
): K8sResourceCommon[] | null => {
  if (!namespacesWithCreated) {
    return null;
  }

  return onlyUserProjects ? namespacesWithCreated.filter(isUserProject) : namespacesWithCreated;
};

export const hasSystemNamespaces = (namespaces: K8sResourceCommon[] | null): boolean =>
  (namespaces ?? []).some((namespace) => !isUserProject(namespace));

export const getNamespaceDropdownConfig = (t: TFunction): DropdownConfig => ({
  allItemsKey: ALL_PROJECTS,
  allItemsTitle: t('All projects'),
  cssPrefix: 'co-namespace-dropdown',
  dataTestId: 'namespace-dropdown-menu',
  itemsLabel: t('Projects'),
  noItemsFoundTitle: t('No projects found'),
  selectPlaceholder: t('Select project...'),
});

export const getResourceNames = (resources: K8sResourceCommon[]): string[] =>
  resources.map(getName).filter((name): name is string => Boolean(name) && isDNS1123Label(name));

export const isCreatedProjectOnDropdownCluster = (
  project: K8sResourceCommon,
  cluster?: string,
  accessReviewCluster?: string,
): boolean => {
  const projectCluster = getCluster(project);
  const dropdownCluster = accessReviewCluster ?? cluster;
  return !projectCluster || !dropdownCluster || projectCluster === dropdownCluster;
};

export const getCreatedProjectAccessReview = (
  project: K8sResourceCommon,
  projectAccessReview: FleetAccessReviewResourceAttributes,
): FleetAccessReviewResourceAttributes => {
  const projectCluster = getCluster(project);
  if (!projectCluster || projectCluster === projectAccessReview.cluster) {
    return projectAccessReview;
  }

  return { ...projectAccessReview, cluster: projectCluster };
};

export const pruneExtraProjects = (
  extraProjects: K8sResourceCommon[],
  namespaces: K8sResourceCommon[] | null | undefined,
): K8sResourceCommon[] => {
  if (isEmpty(extraProjects) || isEmpty(namespaces)) {
    return extraProjects;
  }

  const watchedNames = new Set(getResourceNames(namespaces));
  const next = extraProjects.filter((project) => !watchedNames.has(getName(project) ?? ''));
  return next.length === extraProjects.length ? extraProjects : next;
};

export const mergeNamespacesWithCreated = (
  namespaces: K8sResourceCommon[] | null | undefined,
  extraProjects: K8sResourceCommon[],
): K8sResourceCommon[] | null => {
  if (!namespaces && isEmpty(extraProjects)) {
    return null;
  }

  if (!namespaces) {
    return extraProjects;
  }

  if (isEmpty(extraProjects)) {
    return namespaces;
  }

  const byName = new Map<string, K8sResourceCommon>();
  for (const namespace of namespaces) {
    const name = getName(namespace);
    if (name && isDNS1123Label(name)) {
      byName.set(name, namespace);
    }
  }
  for (const project of extraProjects) {
    const name = getName(project);
    if (name && isDNS1123Label(name) && !byName.has(name)) {
      byName.set(name, project);
    }
  }
  return Array.from(byName.values());
};

export const appendCreatedProject = (
  extraProjects: K8sResourceCommon[],
  project: K8sResourceCommon,
): K8sResourceCommon[] => {
  const projectName = getName(project);
  if (!projectName || !isDNS1123Label(projectName)) {
    return extraProjects;
  }

  if (extraProjects.some((existing) => getName(existing) === projectName)) {
    return extraProjects;
  }

  return [...extraProjects, project];
};

export const replacePathSegment = (
  pathname: string,
  currentSegment: string,
  replacementSegment: string,
): string => {
  const segmentStart = pathname.lastIndexOf(currentSegment);
  if (segmentStart === -1) return pathname;

  const segmentEnd = segmentStart + currentSegment.length;
  if (segmentEnd < pathname.length && pathname[segmentEnd] !== '/') return pathname;

  return `${pathname.slice(0, segmentStart)}${replacementSegment}${pathname.slice(segmentEnd)}`;
};
