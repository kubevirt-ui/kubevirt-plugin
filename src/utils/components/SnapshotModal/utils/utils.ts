import { format } from 'date-fns';

import { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { buildOwnerReference, getName } from '@kubevirt-utils/resources/shared';
import { MAX_K8S_NAME_LENGTH } from '@kubevirt-utils/utils/constants';
import { truncateToK8sName } from '@kubevirt-utils/utils/utils';
import { deadlineUnits } from '@virtualmachines/details/tabs/snapshots/utils/consts';
import { getEmptyVMSnapshotResource } from '@virtualmachines/details/tabs/snapshots/utils/helpers';

const DEFAULT_SUFFIX_LENGTH = 'snapshot-yyyyMMdd-kkmmss'.length as 24;
const MAX_REST_LENGTH = (MAX_K8S_NAME_LENGTH - DEFAULT_SUFFIX_LENGTH) as 39;
const RANDOM_CHARS_LENGTH = 8; // -{random 6 characters}-

export const generateSnapshotName = (vm: V1VirtualMachine) => {
  const vmName = getName(vm);
  return truncateToK8sName(vmName, generateSnapshotSuffix(), MAX_K8S_NAME_LENGTH);
};

export const generateBulkSnapshotName = (
  vmName: string,
  snapshotSuffix: string,
  randomSuffix: string,
): string => truncateToK8sName(vmName, `${randomSuffix}-${snapshotSuffix}`, MAX_K8S_NAME_LENGTH);

export const generateSnapshotSuffix = () => {
  const date = new Date();
  const formattedDate = format(date, 'yyyyMMdd-kkmmss');
  return `snapshot-${formattedDate}`;
};

export const getMaxSuffixLength = (vmNameLength: number) => {
  const restLength = vmNameLength + RANDOM_CHARS_LENGTH;

  if (restLength > MAX_REST_LENGTH) {
    return DEFAULT_SUFFIX_LENGTH;
  }

  return MAX_K8S_NAME_LENGTH - restLength;
};

export const generateSnapshot = (
  vm: V1VirtualMachine,
  snapshotName: string,
  description: string,
  deadline: string,
  deadlineUnit: deadlineUnits,
) => {
  const snapshot = getEmptyVMSnapshotResource(vm);
  const ownerReference = buildOwnerReference(vm, { blockOwnerDeletion: false });

  snapshot.metadata.name = snapshotName;
  snapshot.metadata.ownerReferences = [ownerReference];
  if (description) {
    snapshot.metadata.annotations = { description };
  }
  if (deadline) {
    snapshot.spec.failureDeadline = `${deadline}${deadlineUnit}`;
  }

  return snapshot;
};
