import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getDataVolumeTemplates,
  getDisks,
  getVolumes,
} from '@kubevirt-utils/resources/vm/utils/selectors';

// Storage groups owned by the VM generator. A change to any of them is a generated storage change.
export const getGeneratedStorage = (vm: V1VirtualMachine): Record<string, unknown> => ({
  dataVolumeTemplates: getDataVolumeTemplates(vm),
  disks: getDisks(vm),
  volumes: getVolumes(vm),
});
