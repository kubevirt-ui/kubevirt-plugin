import { INSTALLATION_CDROM_NAME } from '@catalog/templatescatalog/components/TemplatesCatalogDrawer/StorageSection/constants';
import { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName } from '@kubevirt-utils/resources/shared';
import {
  getTemplateAdditionalObjects,
  getTemplateVirtualMachineObject,
  isVirtualMachineTemplate,
  Template,
} from '@kubevirt-utils/resources/template';
import { processOpenShiftTemplate } from '@kubevirt-utils/resources/template/utils/processOpenShiftTemplate';
import { processVirtualMachineTemplate } from '@kubevirt-utils/resources/template/utils/processVirtualMachineTemplate';
import { getDataVolumeSourceHTTP } from '@kubevirt-utils/resources/vm/utils/dataVolumeTemplate/selectors';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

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
  if (isVirtualMachineTemplate(selectedTemplate)) {
    const vm = await processVirtualMachineTemplate(selectedTemplate, cluster, vmName);

    return { additionalObjects: [], vm };
  }

  const processedTemplate = await processOpenShiftTemplate(
    selectedTemplate,
    namespace,
    cluster,
    vmName,
  );

  return {
    additionalObjects: getTemplateAdditionalObjects(processedTemplate),
    vm: getTemplateVirtualMachineObject(processedTemplate),
  };
};

export const applyCertConfigMapToCDRom = (
  vmObject: V1VirtualMachine,
  certConfigMapName: string | undefined,
) => {
  if (!certConfigMapName) return;

  const cdromDVTemplate = vmObject.spec?.dataVolumeTemplates?.find(
    (dvt) => getName(dvt).endsWith(INSTALLATION_CDROM_NAME) && getDataVolumeSourceHTTP(dvt),
  );

  if (cdromDVTemplate) {
    cdromDVTemplate.spec.source.http.certConfigMap = certConfigMapName;
  }
};
