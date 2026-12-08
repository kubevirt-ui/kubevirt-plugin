import {
  type K8sIoApiCoreV1Affinity,
  type K8sIoApiCoreV1Toleration,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getAnnotation } from '@kubevirt-utils/resources/shared/metadata';
import { getLabel } from '@kubevirt-utils/resources/shared/metadata';
import { WORKLOADS_LABELS } from '@kubevirt-utils/resources/template/utils/constants';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';
import { VM_WORKLOAD_ANNOTATION } from '@kubevirt-utils/resources/vm/utils/annotations';

import { ANNOTATIONS, LABELS } from './constants';

export const getAffinity = (template: Template): K8sIoApiCoreV1Affinity =>
  getTemplateVirtualMachineObject(template)?.spec?.template?.spec?.affinity ?? {};

export const getEvictionStrategy = (template: Template): string =>
  getTemplateVirtualMachineObject(template)?.spec?.template?.spec?.evictionStrategy;

export const getNodeSelector = (template: Template): Record<string, string> | undefined =>
  getTemplateVirtualMachineObject(template)?.spec?.template?.spec?.nodeSelector;

export const getTemplateProviderName = (template: Template): string =>
  getAnnotation(template, ANNOTATIONS.providerName, null) ??
  getLabel(template, LABELS.provider, null) ??
  getAnnotation(template, ANNOTATIONS.providerDisplayName, null);

export const getTemplateWorkload = (template: Template): string =>
  getTemplateVirtualMachineObject(template)?.spec?.template?.metadata?.annotations?.[
    VM_WORKLOAD_ANNOTATION
  ];

export const getTolerations = (template: Template): K8sIoApiCoreV1Toleration[] | undefined =>
  getTemplateVirtualMachineObject(template)?.spec?.template?.spec?.tolerations;

// t('Other')
export const getWorkloadProfile = (template: Template): string =>
  WORKLOADS_LABELS[getTemplateWorkload(template)] ?? 'Other';

export const getVMTemplateBaseName = (template: Template): { name: string; namespace: string } => {
  const name = getLabel(template, LABELS.name);
  const namespace = getLabel(template, LABELS.namespace);

  return name && namespace ? { name, namespace } : null;
};
