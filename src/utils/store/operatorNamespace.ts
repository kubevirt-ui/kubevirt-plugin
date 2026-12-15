import { ProjectModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  KUBEVIRT_HYPERCONVERGED,
  KUBEVIRT_OS_IMAGES_NS,
  OPENSHIFT_CNV,
  OPENSHIFT_OS_IMAGES_NS,
} from '@kubevirt-utils/constants/constants';
import { startLegacyKubevirtUserSettingsMigration } from '@kubevirt-utils/hooks/useKubevirtUserSettings/utils/migrateLegacyKubevirtUserSettings';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { DEFAULT_OPERATOR_NAMESPACE } from '@kubevirt-utils/utils/utils';
import { k8sList, type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { signal } from '@preact/signals-react';

export const operatorNamespaceSignal = signal<null | string>(null);

const resolveOperatorNamespace = async (): Promise<string> => {
  const projectsResponse = await k8sList<K8sResourceCommon>({
    model: ProjectModel,
    queryParams: {},
  });

  const projects = Array.isArray(projectsResponse)
    ? projectsResponse
    : projectsResponse?.items || [];

  if (projects.some((project) => getName(project) === OPENSHIFT_OS_IMAGES_NS)) {
    return OPENSHIFT_CNV;
  }
  if (projects.some((project) => getName(project) === KUBEVIRT_OS_IMAGES_NS)) {
    return KUBEVIRT_HYPERCONVERGED;
  }

  return DEFAULT_OPERATOR_NAMESPACE;
};

const setOperatorNamespace = (ns: string): void => {
  startLegacyKubevirtUserSettingsMigration(ns);
  operatorNamespaceSignal.value = ns;
};

resolveOperatorNamespace()
  .then(setOperatorNamespace)
  .catch(() => {
    setOperatorNamespace(DEFAULT_OPERATOR_NAMESPACE);
  });
