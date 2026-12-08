import {
  type V1beta1VirtualMachineClusterInstancetype,
  type V1beta1VirtualMachineInstancetype,
  type V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { K8S_OPS } from '@kubevirt-utils/constants/constants';
import type { WORKLOADS } from '@kubevirt-utils/resources/template/utils/constants';
import { DESCRIPTION_ANNOTATION } from '@kubevirt-utils/resources/vm/utils/annotations';
import { patchVM } from '@kubevirt-utils/resources/vm/utils/patch';
import {
  getDevices,
  getHostname,
  getWorkload,
} from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { getPanicDevices } from '@kubevirt-utils/resources/vm/utils/selectors/panicSelectors';
import { updateVM } from '@kubevirt-utils/resources/vm/utils/update';

import { buildVirtualMachineResourcePatches } from './vmDataUtils';

export const onSubmitYAML = (updatedVM: V1VirtualMachine): Promise<V1VirtualMachine> =>
  updateVM(updatedVM);

export const updateGuestSystemAccessLog = (
  updatedVM: V1VirtualMachine,
  checked: boolean,
): Promise<V1VirtualMachine> =>
  patchVM(updatedVM, [
    {
      op: 'replace',
      path: `/spec/template/spec/domain/devices/logSerialConsole`,
      value: checked,
    },
  ]);

export const updateDescription = (
  updatedVM: V1VirtualMachine,
  updatedDescription: string,
): Promise<V1VirtualMachine> =>
  patchVM(updatedVM, [
    {
      op: 'replace',
      path: `/metadata/annotations/${DESCRIPTION_ANNOTATION}`,
      value: updatedDescription,
    },
  ]);

export const updateWorkload = (
  updatedVM: V1VirtualMachine,
  newWorkload: WORKLOADS,
): Promise<V1VirtualMachine> | undefined => {
  const vmWorkload = getWorkload(updatedVM);
  if (vmWorkload === newWorkload) {
    return;
  }

  return patchVM(updatedVM, [
    {
      op: 'replace',
      path: `/spec/template/metadata/annotations/vm.kubevirt.io~1workload`,
      value: newWorkload,
    },
  ]);
};

export const updatedVirtualMachine = (
  originalVM: V1VirtualMachine,
  updatedVM: V1VirtualMachine,
): Promise<V1VirtualMachine> =>
  patchVM(updatedVM, buildVirtualMachineResourcePatches(originalVM, updatedVM));

export const updatedInstanceType = (
  vmToBeUpdated: V1VirtualMachine,
  instanceType: V1beta1VirtualMachineClusterInstancetype | V1beta1VirtualMachineInstancetype,
): Promise<V1VirtualMachine> =>
  patchVM(vmToBeUpdated, [
    {
      op: 'replace',
      path: `/spec/instancetype`,
      value: { kind: instanceType.kind, name: instanceType.metadata.name },
    },
  ]);

export const updatedHostname = (updatedVM: V1VirtualMachine): Promise<V1VirtualMachine> =>
  patchVM(updatedVM, [
    {
      op: 'replace',
      path: `/spec/template/spec/hostname`,
      value: getHostname(updatedVM),
    },
  ]);

export const updateHeadlessMode = (
  updatedVM: V1VirtualMachine,
  checked: boolean,
): Promise<V1VirtualMachine> =>
  patchVM(updatedVM, [
    {
      op: 'replace',
      path: `/spec/template/spec/domain/devices/autoattachGraphicsDevice`,
      value: checked ? false : null,
    },
  ]);

const VSOCK_DEVICE_PATH = `/spec/template/spec/domain/devices/autoattachVSOCK`;
const PANIC_DEVICES_PATH = `/spec/template/spec/domain/devices/panicDevices`;

export const updateVSOCK = (
  updatedVM: V1VirtualMachine,
  checked: boolean,
): Promise<V1VirtualMachine> => {
  const hasAutoattachVSOCK = getDevices(updatedVM)?.autoattachVSOCK;

  return patchVM(updatedVM, [
    {
      op: hasAutoattachVSOCK ? K8S_OPS.REPLACE : K8S_OPS.ADD,
      path: VSOCK_DEVICE_PATH,
      value: checked,
    },
  ]);
};

export const updatePanicDetection = (
  updatedVM: V1VirtualMachine,
  checked: boolean,
  panicDeviceModel: string,
): Promise<V1VirtualMachine> => {
  const hasPanicDevices = getPanicDevices(updatedVM) !== undefined;

  if (!checked && !hasPanicDevices) {
    return Promise.resolve(updatedVM);
  }

  const patch = checked
    ? {
        op: hasPanicDevices ? K8S_OPS.REPLACE : K8S_OPS.ADD,
        path: PANIC_DEVICES_PATH,
        value: [{ model: panicDeviceModel }],
      }
    : {
        op: K8S_OPS.REMOVE,
        path: PANIC_DEVICES_PATH,
      };

  return patchVM(updatedVM, [patch]);
};
