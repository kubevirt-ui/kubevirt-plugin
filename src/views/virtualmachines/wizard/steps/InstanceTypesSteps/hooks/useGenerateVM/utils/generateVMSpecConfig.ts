import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { DEFAULT_INSTANCETYPE_LABEL } from '@kubevirt-utils/constants/instancetypes-and-preferences';
import { VirtualMachineInstancetypeModel } from '@kubevirt-utils/models';
import { detectBootableVolumeIsIso } from '@kubevirt-utils/resources/bootableresources/isoHelpers';
import { getPVCStorageClassName } from '@kubevirt-utils/resources/bootableresources/selectors';
import { getLabels } from '@kubevirt-utils/resources/shared/metadata';
import { getDefaultRunningStrategy } from '@kubevirt-utils/resources/vm/utils/constants';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';

import { type GenerateVMSpecConfiguration } from '../types';

import { getBootDataVolumeName } from './bootVolumeNames';
import { getDataVolumeTemplates } from './generateVMSpecTemplateConfig';
import { getSelectedPreferenceMatcher } from './getSelectedPreference';
import { getSpecTemplateConfiguration } from './getSpecTemplateConfiguration';

type VMSpec = NonNullable<V1VirtualMachine['spec']>;

export const getSpecConfiguration = ({
  context,
  instanceType,
  vmNamespace,
}: GenerateVMSpecConfiguration): VMSpec => {
  const { bootVolume, compute: selectedInstanceType, preference, useBootSource } = instanceType;
  const selectedBootableVolume = bootVolume?.volume;
  const customDiskSize = bootVolume?.diskSize;
  const dvSource = bootVolume?.dataVolumeSource;
  const pvcSource = bootVolume?.persistentVolumeClaimSource;
  const {
    enableMultiArchBootImageImport,
    isIPv6SingleStack,
    isUDNManagedNamespace,
    populatedCloudInitYAML,
    vmCreationNad,
    vmName,
  } = context;

  const { kind: selectPreferenceKind, name: selectedPreference } = getSelectedPreferenceMatcher(
    selectedBootableVolume,
    preference,
  );
  const instanceTypeName =
    selectedInstanceType?.name ?? getLabels(selectedBootableVolume)?.[DEFAULT_INSTANCETYPE_LABEL];
  const hasBootVolume = useBootSource && !isEmpty(selectedBootableVolume);
  const isIso =
    hasBootVolume && (bootVolume?.isIso ?? detectBootableVolumeIsIso(selectedBootableVolume));
  const storageClassName = getPVCStorageClassName(pvcSource);
  const volumeName = getBootDataVolumeName(vmName);

  return {
    ...(hasBootVolume &&
      selectedBootableVolume && {
        dataVolumeTemplates: getDataVolumeTemplates({
          customDiskSize,
          dvSource,
          isIso,
          pvcSource,
          selectedBootableVolume,
          storageClassName,
          vmName,
          volumeName,
        }),
      }),
    ...(instanceTypeName && {
      instancetype: {
        ...(selectedInstanceType?.type === 'user' &&
          selectedInstanceType.kind === VirtualMachineInstancetypeModel.kind && {
            kind: selectedInstanceType.kind,
          }),
        name: instanceTypeName,
      },
    }),
    ...(selectedPreference && {
      preference: {
        name: selectedPreference,
        ...(selectPreferenceKind && { kind: selectPreferenceKind }),
      },
    }),
    runStrategy: getDefaultRunningStrategy(),
    template: getSpecTemplateConfiguration({
      enableMultiArchBootImageImport,
      hasBootVolume,
      isIPv6SingleStack,
      isIso,
      isUDNManagedNamespace,
      populatedCloudInitYAML,
      selectedBootableVolume,
      selectedPreference,
      vmCreationNad,
      vmName,
      vmNamespace,
      volumeName,
    }),
  };
};
