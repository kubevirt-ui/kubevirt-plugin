import { produce } from 'immer';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { DYNAMIC_CREDENTIALS_SUPPORT } from '@kubevirt-utils/components/DynamicSSHKeyInjection/constants/constants';
import { initializeRunStrategyFromTemplateSpec } from '@kubevirt-utils/components/RunStrategyModal/utils';
import { addSecretToVM } from '@kubevirt-utils/components/SSHSecretModal/utils/utils';
import { getLabel, getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import {
  LABEL_USED_TEMPLATE_NAME,
  LABEL_USED_TEMPLATE_NAMESPACE,
} from '@kubevirt-utils/resources/template/utils/constants';
import { processOpenShiftTemplate } from '@kubevirt-utils/resources/template/utils/processOpenShiftTemplate';
import { processVirtualMachineTemplate } from '@kubevirt-utils/resources/template/utils/processVirtualMachineTemplate';
import {
  getTemplateAdditionalObjects,
  getTemplateVirtualMachineObject,
} from '@kubevirt-utils/resources/template/utils/selectors';
import {
  isVirtualMachineTemplate,
  type Template,
} from '@kubevirt-utils/resources/template/utils/types';
import { getDataVolumeSourceHTTP } from '@kubevirt-utils/resources/vm/utils/dataVolumeTemplate/selectors';
import {
  getDataVolumeTemplates,
  getRootDataVolumeTemplateSpec,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { ensurePath, isEmpty } from '@kubevirt-utils/utils/utils';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { VM_FOLDER_LABEL } from '@virtualmachines/tree/utils/constants';
import { type BootSourceOverride } from '@virtualmachines/wizard/form/types';
import { INSTALLATION_CDROM_NAME } from '@virtualmachines/wizard/steps/TemplateStep/components/TemplatesCatalog/utils/consts';

export type ResolvedTemplateVM = {
  additionalObjects: K8sResourceCommon[];
  vm: V1VirtualMachine;
};

export const resolveVMFromTemplate = async (
  selectedTemplate: Template,
  namespace: string,
  cluster: string,
  vmName?: string,
): Promise<ResolvedTemplateVM> => {
  const isVMTemplate = isVirtualMachineTemplate(selectedTemplate);

  if (isVMTemplate) {
    const processedTemplate = await processVirtualMachineTemplate(
      selectedTemplate,
      cluster,
      vmName,
    );

    const vm = processedTemplate.virtualMachine;
    if (cluster) vm.cluster = cluster;
    return { additionalObjects: [], vm };
  }

  const processedTemplate = await processOpenShiftTemplate(
    selectedTemplate,
    namespace,
    cluster,
    vmName,
  );
  const vm = getTemplateVirtualMachineObject(processedTemplate);
  if (cluster) vm.cluster = cluster;
  return {
    additionalObjects: getTemplateAdditionalObjects(processedTemplate),
    vm,
  };
};

export const applyCertConfigMapToCDRom = (
  vmObject: V1VirtualMachine,
  certConfigMapName: string | undefined,
): void => {
  if (!certConfigMapName) return;

  const cdromDVTemplate = vmObject.spec?.dataVolumeTemplates?.find(
    (dvt) => getName(dvt).endsWith(INSTALLATION_CDROM_NAME) && getDataVolumeSourceHTTP(dvt),
  );

  if (cdromDVTemplate) {
    cdromDVTemplate.spec.source.http.certConfigMap = certConfigMapName;
  }
};

export const getVMObjectFromTemplate = ({
  description,
  folder,
  namespace,
  selectedTemplate,
  sshSecretName,
  vm,
  vmName,
}: {
  description: string;
  folder: string;
  namespace: string;
  selectedTemplate: null | Template;
  sshSecretName?: string;
  vm: V1VirtualMachine;
  vmName?: string;
}): V1VirtualMachine => {
  const generatedVM = produce(vm, (draftVM) => {
    ensurePath(draftVM, ['metadata.labels', 'metadata.annotations']);

    if (!isEmpty(description)) {
      draftVM.metadata.annotations.description = description;
    }

    const selectedTemplateName = getName(selectedTemplate);

    if (selectedTemplateName) {
      draftVM.metadata.labels[LABEL_USED_TEMPLATE_NAME] = selectedTemplateName;
    } else {
      delete draftVM.metadata.labels[LABEL_USED_TEMPLATE_NAME];
    }

    const selectedTemplateNamespace = getNamespace(selectedTemplate);

    if (selectedTemplateNamespace) {
      draftVM.metadata.labels[LABEL_USED_TEMPLATE_NAMESPACE] = selectedTemplateNamespace;
    } else {
      delete draftVM.metadata.labels[LABEL_USED_TEMPLATE_NAMESPACE];
    }

    if (folder) {
      draftVM.metadata.labels[VM_FOLDER_LABEL] = folder;
    }

    draftVM.metadata.name = vmName ?? getName(draftVM) ?? draftVM.metadata.labels?.app;
    draftVM.metadata.namespace = namespace;
    initializeRunStrategyFromTemplateSpec(draftVM.spec);
  });

  if (sshSecretName) {
    const isDynamic = getLabel(generatedVM, DYNAMIC_CREDENTIALS_SUPPORT) === 'true';
    return addSecretToVM(generatedVM, sshSecretName, isDynamic);
  }

  return generatedVM;
};

export const applyBootSourceOverrideToVM = (
  vm: V1VirtualMachine,
  bootSourceOverride: BootSourceOverride | null,
): V1VirtualMachine => {
  if (!bootSourceOverride) return vm;

  const rootDataVolumeTemplateSpec = getRootDataVolumeTemplateSpec(vm);

  if (!rootDataVolumeTemplateSpec) return vm;

  return produce(vm, (draftVM) => {
    const dataVolumeTemplate = getDataVolumeTemplates(draftVM).find(
      (dvTemplate) => getName(dvTemplate) === getName(rootDataVolumeTemplateSpec),
    );

    if (!dataVolumeTemplate) return;

    dataVolumeTemplate.spec.source = undefined;
    dataVolumeTemplate.spec.sourceRef = bootSourceOverride;
  });
};
