import {
  type ClusterUserDefinedNetworkKind,
  type ClusterUserDefinedNetworkSpec,
} from '@kubevirt-utils/resources/udn/types';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { verifyMatchExpressions } from '@kubevirt-utils/utils/matchExpressions';
import {
  type K8sResourceCommon,
  type MatchExpression,
  Operator,
} from '@openshift-console/dynamic-plugin-sdk';

import { ProjectMappingOption } from './form/constants';

export const toWatchError = (value: unknown): Error | undefined => {
  if (value instanceof Error) {
    return value;
  }
  if (value) {
    return new Error(String(value));
  }
  return undefined;
};

export const isValidProjectMapping = (
  projectMappingOption: ProjectMappingOption,
  namespaceSelector: ClusterUserDefinedNetworkSpec['namespaceSelector'],
): boolean => {
  if (projectMappingOption === ProjectMappingOption.AllProjects) {
    return true;
  }
  if (projectMappingOption === ProjectMappingOption.SelectByLabels) {
    return (
      !isEmpty(namespaceSelector?.matchLabels) &&
      !(
        Object.keys(namespaceSelector?.matchLabels).length === 1 &&
        '' in namespaceSelector?.matchLabels
      )
    );
  }
  return (
    !isEmpty(namespaceSelector?.matchExpressions) &&
    namespaceSelector?.matchExpressions?.some((expr) => !isEmpty(expr?.values))
  );
};

export const getVMNetworkProjects = (
  vmNetwork: ClusterUserDefinedNetworkKind,
  projects: K8sResourceCommon[],
): K8sResourceCommon[] => {
  const namespaceSelector = vmNetwork?.spec?.namespaceSelector ?? {};

  const matchLabelsToExpressions = Object.entries(namespaceSelector.matchLabels ?? {}).map(
    ([key, value]): MatchExpression => ({
      key,
      operator: Operator.Equals,
      values: [value],
    }),
  );

  const matchExpressions = namespaceSelector.matchExpressions ?? [];

  const combinedExpressions = [...matchLabelsToExpressions, ...matchExpressions];

  return projects?.filter((project) => verifyMatchExpressions(project, combinedExpressions)) ?? [];
};
