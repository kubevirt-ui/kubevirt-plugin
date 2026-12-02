import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import { type NetworkAttachmentDefinitionKind } from '@kubevirt-utils/resources/nad/types';
import { type RunStrategy } from '@kubevirt-utils/resources/vm/utils/constants';
import { type VMWizardFormValues } from '@virtualmachines/wizard/form/types';

export type GenerateVMContext = {
  enableMultiArchBootImageImport?: boolean;
  isIPv6SingleStack?: boolean;
  isUDNManagedNamespace: boolean;
  populatedCloudInitYAML: string;
  runStrategy?: RunStrategy;
  sshSecretName?: string;
  vmCreationNad?: NetworkAttachmentDefinitionKind;
  vmName: string;
};

export type GenerateVMArgs = {
  context: GenerateVMContext;
  deployment: VMWizardFormValues['deployment'];
  instanceType: VMWizardFormValues['instanceType'];
};

export type GenerateVMCallback = (props: GenerateVMArgs) => V1VirtualMachine;

export type GenerateVMSpecConfiguration = {
  context: Omit<GenerateVMContext, 'sshSecretName'>;
  instanceType: VMWizardFormValues['instanceType'];
  vmNamespace: string;
};

export type GenerateVMSpecTemplateConfiguration = {
  enableMultiArchBootImageImport?: boolean;
  hasBootVolume: boolean;
  isIPv6SingleStack?: boolean;
  isIso: boolean;
  isUDNManagedNamespace: boolean;
  populatedCloudInitYAML: string;
  selectedBootableVolume: BootableVolume | null;
  selectedPreference?: string;
  vmCreationNad?: NetworkAttachmentDefinitionKind;
  vmName: string;
  vmNamespace: string;
  volumeName: string;
};

export type GenerateVMSpecDataVolumeTemplates = {
  customDiskSize: string | undefined;
  dvSource: NonNullable<VMWizardFormValues['instanceType']['bootVolume']>['dataVolumeSource'];
  isIso: boolean;
  pvcSource: NonNullable<
    VMWizardFormValues['instanceType']['bootVolume']
  >['persistentVolumeClaimSource'];
  selectedBootableVolume: BootableVolume;
  storageClassName: string;
  vmName: string;
  volumeName: string;
};
