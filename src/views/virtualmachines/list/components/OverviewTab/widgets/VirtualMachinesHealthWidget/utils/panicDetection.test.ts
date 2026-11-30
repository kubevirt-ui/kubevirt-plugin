import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { VM_STATUS } from '@kubevirt-utils/resources/vm/utils/vmStatus';

import { countVMsWithoutPanicDetection } from './panicDetection';

const createVM = ({
  name,
  os,
  panicDevices,
  status,
}: {
  name: string;
  os?: string;
  panicDevices?: { model: string }[];
  status: string;
}): V1VirtualMachine => ({
  metadata: {
    labels: status
      ? {
          'kubevirt.io/printableStatus': status,
        }
      : undefined,
    name,
  },
  spec: {
    template: {
      metadata: os
        ? {
            annotations: {
              'vm.kubevirt.io/os': os,
            },
          }
        : undefined,
      spec: {
        domain: {
          devices: panicDevices ? { panicDevices } : {},
        },
      },
    },
  },
  status: {
    printableStatus: status,
  },
});

describe('countVMsWithoutPanicDetection', () => {
  it('counts only running Windows VMs without panic devices', () => {
    const vms = [
      createVM({ name: 'win-missing', os: 'win10', status: VM_STATUS.Running }),
      createVM({
        name: 'win-configured',
        os: 'win10',
        panicDevices: [{ model: 'hyperv' }],
        status: VM_STATUS.Running,
      }),
      createVM({ name: 'win-stopped', os: 'win10', status: VM_STATUS.Stopped }),
      createVM({ name: 'rhel-running', os: 'rhel9', status: VM_STATUS.Running }),
    ];

    expect(countVMsWithoutPanicDetection(vms)).toBe(1);
  });

  it('returns 0 when there are no matching VMs', () => {
    expect(countVMsWithoutPanicDetection([])).toBe(0);
  });
});
