import { type V1beta1DataVolume } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { type IoK8sApiCoreV1PersistentVolumeClaim } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type PreferenceOption } from '@kubevirt-utils/components/AddBootableVolumeModal/types';
import type {
  CloudIdentityFormValues,
  CloudIdentityProvider,
} from '@kubevirt-utils/components/CloudIdentity/types/types';
import { type VolumeSnapshotKind } from '@kubevirt-utils/components/SelectSnapshot/types';
import { type BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { type OperatingSystemType } from '@virtualmachines/wizard/steps/InstanceTypesSteps/GuestOSStep/utils/constants';
import { type VMCreationMethod } from '@virtualmachines/wizard/utils/constants';

export type BootVolumeSelection = {
  dataVolumeSource?: null | V1beta1DataVolume;
  diskSize?: string;
  isIso?: boolean;
  persistentVolumeClaimSource?: IoK8sApiCoreV1PersistentVolumeClaim | null;
  volume: BootableVolume;
  volumeSnapshotSource?: null | VolumeSnapshotKind;
};

export type UserInstanceTypeKind =
  | 'VirtualMachineClusterInstancetype'
  | 'VirtualMachineInstancetype';

export type InstanceTypeSelection =
  | {
      name: string;
      series: string;
      size: string;
      type: 'redhat';
    }
  | {
      kind: UserInstanceTypeKind;
      name: string;
      namespace: string;
      type: 'user';
    };

export type VMWizardDeploymentValues = {
  cluster: string;
  description: string;
  folder: string;
  name: string | undefined;
  project: string;
};

export type VMWizardInstanceTypeValues = {
  bootVolume: BootVolumeSelection | null;
  compute: InstanceTypeSelection | null;
  guestOperatingSystem: PreferenceOption | null;
  operatingSystem: OperatingSystemType;
  preference: null | PreferenceOption;
  useBootSource: boolean;
  volumeNamespace: string;
};

export type BootSourceOverride = {
  kind: 'DataSource';
  name: string;
  namespace: string;
};

export type VMWizardTemplateValues = {
  bootSourceOverride: BootSourceOverride | null;
  selectedTemplate: null | Template;
};

export type VMWizardCloneValues = {
  sourceVM: null | V1VirtualMachine;
};

export type VMWizardPendingCloudIdentity = {
  provider: CloudIdentityProvider;
  values: Omit<CloudIdentityFormValues, 'serviceAccountSource'> & {
    serviceAccountSource: 'new';
  };
};

export type VMWizardCustomizationValues = {
  autoLabelsApplied: boolean;
  pendingCloudIdentity: null | VMWizardPendingCloudIdentity;
  pendingUploadKeys: string[];
  templateAdditionalObjects: K8sResourceCommon[];
  vmDraft: null | V1VirtualMachine;
};

export type VMWizardFormValues = {
  clone: VMWizardCloneValues;
  creationMethod: VMCreationMethod;
  customization: VMWizardCustomizationValues;
  deployment: VMWizardDeploymentValues;
  instanceType: VMWizardInstanceTypeValues;
  template: VMWizardTemplateValues;
};
