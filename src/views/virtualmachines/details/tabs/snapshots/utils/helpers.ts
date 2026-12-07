import { type TFunction } from 'i18next';

import { VirtualMachineModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { VirtualMachineRestoreModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { VirtualMachineSnapshotModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  type V1beta1VirtualMachineRestore,
  type V1beta1VirtualMachineSnapshot,
  type V1VirtualMachine,
  type V1VolumeSnapshotStatus,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { VolumeRestorePolicy } from '@kubevirt-utils/components/SnapshotModal/utils/constants';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { getVolumeSnapshotStatuses } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { DNS1123SubdomainMaxLength } from '@kubevirt-utils/utils/dns1123SubdomainValidation';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { truncateWithSuffix } from '@kubevirt-utils/utils/truncateWithSuffix';

export const getVolumeSnapshotStatusesPartition = (
  volumeSnapshotStatuses: V1VolumeSnapshotStatus[],
): {
  supportedVolumes: V1VolumeSnapshotStatus[];
  unsupportedVolumes: V1VolumeSnapshotStatus[];
} => {
  const supportedVolumes = volumeSnapshotStatuses?.filter((status) => status?.enabled);
  const unsupportedVolumes = volumeSnapshotStatuses?.filter((status) => !status?.enabled);
  return {
    supportedVolumes,
    unsupportedVolumes,
  };
};

export const getVolumeSnapshotStatusesPartitionPerVM = (
  vms: V1VirtualMachine[],
): {
  supportedVolumes: Record<string, V1VolumeSnapshotStatus[]>;
  unsupportedVolumes: Record<string, V1VolumeSnapshotStatus[]>;
} =>
  vms.reduce<{
    supportedVolumes: Record<string, V1VolumeSnapshotStatus[]>;
    unsupportedVolumes: Record<string, V1VolumeSnapshotStatus[]>;
  }>(
    (acc, vm) => {
      const volumeSnapshotStatuses = getVolumeSnapshotStatuses(vm);
      const { supportedVolumes, unsupportedVolumes } =
        getVolumeSnapshotStatusesPartition(volumeSnapshotStatuses);
      const vmName = getName(vm);

      return {
        supportedVolumes: {
          ...acc.supportedVolumes,
          ...(!isEmpty(supportedVolumes) && { [vmName]: supportedVolumes }),
        },
        unsupportedVolumes: {
          ...acc.unsupportedVolumes,
          ...(!isEmpty(unsupportedVolumes) && { [vmName]: unsupportedVolumes }),
        },
      };
    },
    { supportedVolumes: {}, unsupportedVolumes: {} },
  );

const POSITIVE_INTEGER_PATTERN = /^\d+$/;

export const validateSnapshotTimeout = (t: TFunction, timeout: string): string => {
  if (timeout?.length > 0) {
    if (!POSITIVE_INTEGER_PATTERN.test(timeout)) {
      return t('Timeout must be a number');
    }
    if (Number(timeout) <= 0) {
      return t('Timeout must be greater than 0');
    }
  }

  return undefined;
};

export const getEmptyVMSnapshotResource = (vm: V1VirtualMachine): V1beta1VirtualMachineSnapshot => {
  const snapshotResource: V1beta1VirtualMachineSnapshot = {
    apiVersion: `${VirtualMachineSnapshotModel.apiGroup}/${VirtualMachineSnapshotModel.apiVersion}`,
    kind: VirtualMachineSnapshotModel.kind,
    metadata: {
      name: '',
      namespace: vm?.metadata?.namespace,
    },
    spec: {
      source: {
        apiGroup: VirtualMachineModel.apiGroup,
        kind: VirtualMachineModel.kind,
        name: vm?.metadata?.name,
      },
    },
  };
  return snapshotResource;
};

export const getVMRestoreSnapshotResource = (
  snapshot: V1beta1VirtualMachineSnapshot,
): V1beta1VirtualMachineRestore => {
  const restoreName = truncateWithSuffix(
    `restore-${snapshot.metadata.name}`,
    new Date().getTime().toString(),
    DNS1123SubdomainMaxLength,
  );
  const restoreResource: V1beta1VirtualMachineRestore = {
    apiVersion: `${VirtualMachineRestoreModel.apiGroup}/${VirtualMachineRestoreModel.apiVersion}`,
    kind: VirtualMachineRestoreModel.kind,
    metadata: {
      name: restoreName,
      namespace: snapshot.metadata.namespace,
      ownerReferences: [...(snapshot.metadata.ownerReferences ?? [])],
    },
    spec: {
      target: {
        apiGroup: VirtualMachineModel.apiGroup,
        kind: VirtualMachineModel.kind,
        name: snapshot.spec.source.name,
      },
      virtualMachineSnapshotName: snapshot.metadata.name,
      volumeRestorePolicy: VolumeRestorePolicy.InPlace,
    },
  };
  return restoreResource;
};
