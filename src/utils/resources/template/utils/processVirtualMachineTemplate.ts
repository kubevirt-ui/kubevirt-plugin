import { type V1beta1VirtualMachineTemplate } from '@kubevirt-ui-ext/kubevirt-api/virt-template';
import { VirtualMachineTemplateModel } from '@kubevirt-utils/models';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getKubevirtBaseAPIPath } from '@multicluster/k8sRequests';
import { consoleFetch } from '@openshift-console/dynamic-plugin-sdk';

import { NAME_PARAMETER } from './constants';
import { generateVMName } from './helpers';
import { getParameters } from './selectors';
import { type ProcessedVirtualMachineTemplate, type ProcessOptions } from './types';

const API_GROUP_VERSION = 'subresources.template.kubevirt.io/v1beta1';

const buildParameterOverrides = (
  template: V1beta1VirtualMachineTemplate,
  vmName?: string,
): Record<string, string> => {
  const overrides: Record<string, string> = {};

  for (const param of getParameters(template) ?? []) {
    if (param.name === NAME_PARAMETER) {
      overrides.NAME = vmName ?? generateVMName(template);
    } else if (param.value) {
      overrides[param.name] = param.value;
    }
  }

  return overrides;
};

export const processVirtualMachineTemplate = async (
  template: V1beta1VirtualMachineTemplate,
  cluster?: string,
  vmName?: string,
): Promise<ProcessedVirtualMachineTemplate> => {
  const basePath = await getKubevirtBaseAPIPath(cluster);
  const url = `${basePath}/apis/${API_GROUP_VERSION}/namespaces/${getNamespace(template)}/${
    VirtualMachineTemplateModel.plural
  }/${getName(template)}/process`;

  const processOptions: ProcessOptions = {
    apiVersion: API_GROUP_VERSION,
    kind: 'ProcessOptions',
    parameters: buildParameterOverrides(template, vmName),
  };

  const response = await consoleFetch(url, {
    body: JSON.stringify(processOptions),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });

  const processedTemplate = (await response.json()) as ProcessedVirtualMachineTemplate & {
    cluster?: string;
  };

  if (cluster) processedTemplate.cluster = cluster;

  return processedTemplate;
};
