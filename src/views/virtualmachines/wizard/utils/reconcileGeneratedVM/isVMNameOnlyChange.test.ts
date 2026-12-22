import {
  type V1DataVolumeTemplateSpec,
  type V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getBootDataVolumeName,
  getIsoBlankDataVolumeName,
} from '@virtualmachines/wizard/steps/InstanceTypesSteps/hooks/useGenerateVM/utils/bootVolumeNames';
import {
  getDomainDisks,
  getTemplateVolumes,
} from '@virtualmachines/wizard/steps/InstanceTypesSteps/hooks/useGenerateVM/utils/templateVolumeAndDisk';

import { isVMNameOnlyChange } from './isVMNameOnlyChange';

type VMOptions = {
  cores?: number;
  description?: string;
  instanceType?: string;
  isIso?: boolean;
  storage?: string;
};

const createDVT = (dataVolumeName: string, storage: string): V1DataVolumeTemplateSpec =>
  ({
    metadata: { name: dataVolumeName },
    spec: { storage: { resources: { requests: { storage } } } },
  }) as V1DataVolumeTemplateSpec;

// Disks and volumes come from the real generator helpers, so the derived names cannot drift.
const createVM = (
  vmName: string,
  { cores = 2, description, instanceType, isIso = false, storage = '30Gi' }: VMOptions = {},
): V1VirtualMachine => {
  const bootVolumeName = getBootDataVolumeName(vmName);
  const blankVolumeName = getIsoBlankDataVolumeName(vmName);

  return {
    apiVersion: 'kubevirt.io/v1',
    kind: 'VirtualMachine',
    metadata: {
      ...(description && { annotations: { description } }),
      name: vmName,
      namespace: 'test-namespace',
    },
    spec: {
      dataVolumeTemplates: isIso
        ? [createDVT(bootVolumeName, storage), createDVT(blankVolumeName, storage)]
        : [createDVT(bootVolumeName, storage)],
      ...(instanceType && { instancetype: { name: instanceType } }),
      template: {
        spec: {
          domain: { cpu: { cores }, devices: { disks: getDomainDisks(isIso, vmName) } },
          volumes: getTemplateVolumes(bootVolumeName, isIso, vmName, true, ''),
        },
      },
    },
  } as V1VirtualMachine;
};

describe('isVMNameOnlyChange', () => {
  it('returns true when only the VM name and the names derived from it changed', () => {
    expect(isVMNameOnlyChange(createVM('old-vm'), createVM('new-vm'))).toBe(true);
  });

  it('returns true for the ISO flow with CD-ROM and blank DataVolume names', () => {
    const previousVM = createVM('old-vm', { isIso: true });
    const nextVM = createVM('new-vm', { isIso: true });

    expect(isVMNameOnlyChange(previousVM, nextVM)).toBe(true);
  });

  it('returns true when the previous name is a prefix of the next one', () => {
    expect(isVMNameOnlyChange(createVM('my-vm'), createVM('my-vm-2'))).toBe(true);
  });

  it('returns true for names that contain dots, including the dashed CD-ROM disk name', () => {
    const previousVM = createVM('my.old.vm', { isIso: true });
    const nextVM = createVM('my.new.vm', { isIso: true });

    expect(isVMNameOnlyChange(previousVM, nextVM)).toBe(true);
  });

  it('returns true for long names whose derived DataVolume names are not truncated', () => {
    expect(isVMNameOnlyChange(createVM('a'.repeat(50)), createVM('b'.repeat(50)))).toBe(true);
  });

  it('returns true for the shortest supported name length', () => {
    expect(isVMNameOnlyChange(createVM('abc'), createVM('xyz'))).toBe(true);
  });

  it('returns false when the name is the same', () => {
    expect(isVMNameOnlyChange(createVM('same-vm'), createVM('same-vm'))).toBe(false);
  });

  it('returns true when the name changed together with the compute configuration', () => {
    expect(isVMNameOnlyChange(createVM('old-vm'), createVM('new-vm', { cores: 4 }))).toBe(true);
  });

  it('returns true when the name changed together with the description', () => {
    const nextVM = createVM('new-vm', { description: 'user description' });

    expect(isVMNameOnlyChange(createVM('old-vm'), nextVM)).toBe(true);
  });

  it('returns true when the name changed together with the instance type', () => {
    const previousVM = createVM('old-vm', { instanceType: 'u1.medium' });
    const nextVM = createVM('new-vm', { instanceType: 'u1.large' });

    expect(isVMNameOnlyChange(previousVM, nextVM)).toBe(true);
  });

  it('returns false when the name changed together with the storage configuration', () => {
    const nextVM = createVM('new-vm', { storage: '50Gi' });

    expect(isVMNameOnlyChange(createVM('old-vm'), nextVM)).toBe(false);
  });

  it('returns false when the name changed together with the boot source mode', () => {
    const nextVM = createVM('new-vm', { isIso: true });

    expect(isVMNameOnlyChange(createVM('old-vm'), nextVM)).toBe(false);
  });

  it('returns false when a derived DataVolume name was truncated to 63 characters', () => {
    expect(isVMNameOnlyChange(createVM('a'.repeat(70)), createVM('b'.repeat(70)))).toBe(false);
  });

  it.each([
    ['one character', 'a', 'b'],
    ['two characters', 'ab', 'cd'],
  ])('returns false for names with %s', (_, previousName, nextName) => {
    expect(isVMNameOnlyChange(createVM(previousName), createVM(nextName))).toBe(false);
  });

  it('returns false when a VM has no name', () => {
    expect(isVMNameOnlyChange({} as V1VirtualMachine, createVM('new-vm'))).toBe(false);
    expect(isVMNameOnlyChange(createVM('old-vm'), {} as V1VirtualMachine)).toBe(false);
  });
});
