import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getStatusPhase } from '@kubevirt-utils/resources/shared/conditions';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { universalComparator } from '@kubevirt-utils/utils/utils';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

import { SYSTEM_NAMESPACES, SYSTEM_NAMESPACES_PREFIX } from './constants';

export const isSystemNamespace = (projectName: string): boolean => {
  const startsWithNamespace = SYSTEM_NAMESPACES_PREFIX.some((ns) => projectName.startsWith(ns));
  const isNamespace = SYSTEM_NAMESPACES.includes(projectName);

  return startsWithNamespace || isNamespace;
};

export const getProjectsWithVMs = (vms: V1VirtualMachine[]): string[] =>
  [...new Set(vms?.map(getNamespace))].sort((a, b) => universalComparator(a, b));

export const isNamespaceTerminating = (namespace: K8sResourceCommon): boolean =>
  Boolean(namespace?.metadata?.deletionTimestamp) || getStatusPhase(namespace) === 'Terminating';
