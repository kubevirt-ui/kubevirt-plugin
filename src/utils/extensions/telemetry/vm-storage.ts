import { type V1VirtualMachine, type V1Volume } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';

import { eventMonitor, getTelemetryErrorMessage } from './telemetry';
import {
  VM_CLONED,
  VM_DISK_ATTACHED,
  VM_DISK_HOTPLUG_ADDED,
  VM_DISK_HOTPLUG_FAILED,
  VM_DISK_HOTPLUG_REMOVED,
  VM_DISK_SUMMARY,
  VM_SNAPSHOT_CREATED,
  VM_SNAPSHOT_RESTORED,
} from './utils/constants';
import {
  TELEMETRY_DISK_TYPE,
  TELEMETRY_HOTPLUG_OPERATION,
  TELEMETRY_VM_STATE,
} from './utils/telemetry-event-constants';
import { type HotplugOperationTelemetry, type SnapshotStatusTelemetry } from './utils/types';

const getDiskTypes = (volumes: V1Volume[]): string[] =>
  volumes
    .map((volume) => {
      if (volume.persistentVolumeClaim) return TELEMETRY_DISK_TYPE.PERSISTENT_VOLUME_CLAIM;
      if (volume.containerDisk) return TELEMETRY_DISK_TYPE.CONTAINER_DISK;
      if (volume.dataVolume) return TELEMETRY_DISK_TYPE.DATA_VOLUME;
      if (volume.ephemeral) return TELEMETRY_DISK_TYPE.EPHEMERAL;
      return TELEMETRY_DISK_TYPE.OTHER;
    })
    .filter((type, index, arr) => arr.indexOf(type) === index);

export const logVMDiskAttached = (properties?: {
  provisioner?: string;
  requestedSizeGi?: number;
  storageClass?: string;
}): void => {
  eventMonitor(VM_DISK_ATTACHED, properties ?? {});
};

export const logVMDiskHotplug = (
  operation: HotplugOperationTelemetry,
  error?: Error | string,
): void => {
  if (error) {
    eventMonitor(VM_DISK_HOTPLUG_FAILED, {
      errorMessage: getTelemetryErrorMessage(error),
      operation,
      vmState: TELEMETRY_VM_STATE.RUNNING,
    });
    return;
  }

  const eventName =
    operation === TELEMETRY_HOTPLUG_OPERATION.ADD ? VM_DISK_HOTPLUG_ADDED : VM_DISK_HOTPLUG_REMOVED;
  eventMonitor(eventName, { operation, vmState: TELEMETRY_VM_STATE.RUNNING });
};

export const logVMSnapshotCreated = (
  status: SnapshotStatusTelemetry,
  properties?: {
    errorMessage?: string;
    snapshotSizeMB?: number;
  },
): void => {
  eventMonitor(VM_SNAPSHOT_CREATED, { status, ...properties });
};

export const logVMSnapshotRestored = (
  status: SnapshotStatusTelemetry,
  properties?: {
    errorMessage?: string;
  },
): void => {
  eventMonitor(VM_SNAPSHOT_RESTORED, { status, ...properties });
};

export const logVMCloned = (properties: {
  diskSizeGi?: number;
  sourceStorageClass?: string;
  status: SnapshotStatusTelemetry;
  targetStorageClass?: string;
}): void => {
  eventMonitor(VM_CLONED, properties);
};

export const logVMDiskSummary = (vm: V1VirtualMachine): void => {
  const volumes = getVolumes(vm);
  eventMonitor(VM_DISK_SUMMARY, {
    diskCount: volumes.length,
    diskTypes: getDiskTypes(volumes),
  });
};
