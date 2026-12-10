import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';

import { getDetailsTabMainIds } from './search';

const getCpuMemorySearchItem = (vm: V1VirtualMachine) =>
  getDetailsTabMainIds(vm).find(({ id }) => id === 'cpu-memory');

describe('getDetailsTabMainIds', () => {
  it('disables CPU and memory search for a wizard creation of a new InstanceType VM', () => {
    const vm = { spec: { instancetype: { name: 'small' } } } as V1VirtualMachine;

    expect(getCpuMemorySearchItem(vm)?.isDisabled).toBe(true);
  });

  it('keeps CPU and memory search enabled for a persisted InstanceType VM', () => {
    const vm = {
      metadata: { creationTimestamp: '2026-12-10T00:00:00Z' },
      spec: { instancetype: { name: 'small' } },
    } as V1VirtualMachine;

    expect(getCpuMemorySearchItem(vm)?.isDisabled).toBe(false);
  });
});
