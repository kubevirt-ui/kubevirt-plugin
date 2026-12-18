import { type ComponentClass, type FC } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { ErrorIcon } from '@kubevirt-utils/components/ErrorIcon/ErrorIcon';
import { GreenRunningIcon } from '@kubevirt-utils/icons/GreenRunningIcon';
import {
  getVMRestoringStatus,
  getVMSnapshottingStatus,
  getVMStatus,
} from '@kubevirt-utils/resources/shared/vmAndDataSources';
import { ERROR_STATUS, VM_ERROR_STATUSES } from '@kubevirt-utils/resources/vm/utils/vmStatus';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import {
  HourglassHalfIcon,
  InProgressIcon,
  MigrationIcon,
  OffIcon,
  PausedIcon,
  UnknownIcon,
} from '@patternfly/react-icons';

// https://github.com/kubevirt/api/blob/9689e71fe2bed9e7da5f165760bbbf6981cc1087/core/v1/types.go#L1277
export const printableVMStatus = {
  Deleting: 'Deleting',
  Migrating: 'Migrating',
  Paused: 'Paused',
  Provisioning: 'Provisioning',
  Running: 'Running',
  Starting: 'Starting',
  Stopped: 'Stopped',
  Stopping: 'Stopping',
  Terminating: 'Terminating',
  Unknown: 'Unknown',
  WaitingForReceiver: 'WaitingForReceiver',
  WaitingForVolumeBinding: 'WaitingForVolumeBinding',
};

export const errorPrintableVMStatus = {
  CrashLoopBackOff: 'CrashLoopBackOff',
  DataVolumeError: 'DataVolumeError',
  ErrImagePull: 'ErrImagePull',
  ErrorDataVolumeNotFound: 'ErrorDataVolumeNotFound',
  ErrorPvcNotFound: 'ErrorPvcNotFound',
  ErrorUnschedulable: 'ErrorUnschedulable',
  ImagePullBackOff: 'ImagePullBackOff',
};

export const STATUS_LIST = [...Object.keys(printableVMStatus), ERROR_STATUS];

export const STATUS_VALUE_GROUPS: string[][] = [
  [
    printableVMStatus.Running,
    printableVMStatus.Migrating,
    printableVMStatus.Paused,
    printableVMStatus.Stopped,
    ERROR_STATUS,
    printableVMStatus.Unknown,
  ],
  [
    printableVMStatus.Starting,
    printableVMStatus.Provisioning,
    printableVMStatus.WaitingForVolumeBinding,
    printableVMStatus.WaitingForReceiver,
  ],
  [printableVMStatus.Stopping, printableVMStatus.Deleting, printableVMStatus.Terminating],
];

const errorPrintableStatuses: string[] = [...VM_ERROR_STATUSES];

export const isErrorPrintableStatus = (printableStatus: string): boolean =>
  errorPrintableStatuses.includes(printableStatus);

export const getVMStatusIcon = (status: string): ComponentClass | FC => {
  switch (status) {
    case printableVMStatus.Stopped:
      return OffIcon;
    case printableVMStatus.Provisioning:
    case printableVMStatus.WaitingForVolumeBinding:
      return HourglassHalfIcon;
    case printableVMStatus.Starting:
    case printableVMStatus.Stopping:
    case printableVMStatus.Terminating:
    case printableVMStatus.WaitingForReceiver:
      return InProgressIcon;
    case printableVMStatus.Running:
      return GreenRunningIcon;
    case printableVMStatus.Paused:
      return PausedIcon;
    case printableVMStatus.Migrating:
      return MigrationIcon;
    case errorPrintableVMStatus[status]:
      return ErrorIcon;
    default:
      return UnknownIcon;
  }
};

export const isStopped = (vm: V1VirtualMachine): boolean =>
  getVMStatus(vm) === printableVMStatus.Stopped;

export const isPaused = (vm: V1VirtualMachine): boolean =>
  getVMStatus(vm) === printableVMStatus.Paused;

export const isRestoring = (vm: V1VirtualMachine): boolean => !isEmpty(getVMRestoringStatus(vm));

export const isSnapshotting = (vm: V1VirtualMachine): boolean =>
  !isEmpty(getVMSnapshottingStatus(vm));
