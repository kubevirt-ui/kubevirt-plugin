import { isSystemNamespace } from '@kubevirt-utils/resources/namespace/helper';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import type { K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

export const extractName = (resource: K8sResourceCommon): string => getName(resource);

export const isUserProject = (project: K8sResourceCommon): boolean =>
  !isSystemNamespace(getName(project) ?? '');

export const identity = <T>(value: T): T => value;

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
