import { ProjectModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  KUBEVIRT_HYPERCONVERGED,
  KUBEVIRT_OS_IMAGES_NS,
  OPENSHIFT_CNV,
  OPENSHIFT_OS_IMAGES_NS,
} from '@kubevirt-utils/constants/constants';
import { markLegacyMigrationSettled } from '@kubevirt-utils/hooks/useKubevirtUserSettings/legacyMigrationState';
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
  // Lazy import keeps the migration module out of the early Module Federation init path (CNV-102854)
  import('@kubevirt-utils/hooks/useKubevirtUserSettings/utils/migrateLegacyKubevirtUserSettings')
    .then(({ startLegacyKubevirtUserSettingsMigration }) =>
      startLegacyKubevirtUserSettingsMigration(ns),
    )
    // A failed chunk load or migration start must not keep user settings waiting for the migration
    .catch(markLegacyMigrationSettled);
  operatorNamespaceSignal.value = ns;
};

resolveOperatorNamespace()
  .then(setOperatorNamespace)
  .catch(() => {
    setOperatorNamespace(DEFAULT_OPERATOR_NAMESPACE);
  });
