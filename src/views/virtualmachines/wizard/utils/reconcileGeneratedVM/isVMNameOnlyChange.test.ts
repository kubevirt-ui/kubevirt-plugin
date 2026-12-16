import {
  type V1DataVolumeTemplateSpec,
  type V1Disk,
  type V1VirtualMachine,
  type V1Volume,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getBootDataVolumeName,
  getIsoBlankDataVolumeName,
  getIsoCdromDiskName,
} from '@virtualmachines/wizard/steps/InstanceTypesSteps/hooks/useGenerateVM/utils/bootVolumeNames';

import { isVMNameOnlyChange } from './isVMNameOnlyChange';

type VMOptions = {
  cores?: number;
  isIso?: boolean;
  storage?: string;
};

const createDVT = (dataVolumeName: string, storage: string): V1DataVolumeTemplateSpec =>
  ({
    metadata: { name: dataVolumeName },
    spec: { storage: { resources: { requests: { storage } } } },
  }) as V1DataVolumeTemplateSpec;

// Mirrors the storage the wizard generates: DataVolume and CD-ROM names derive from the VM name.
const createVM = (
  vmName: string,
  { cores = 2, isIso = false, storage = '30Gi' }: VMOptions = {},
): V1VirtualMachine => {
  const bootVolumeName = getBootDataVolumeName(vmName);
  const blankVolumeName = getIsoBlankDataVolumeName(vmName);
  const cdromName = getIsoCdromDiskName(vmName);

  const disks: V1Disk[] = isIso
    ? [
        { bootOrder: 2, cdrom: { bus: 'sata' }, name: cdromName },
        { bootOrder: 1, name: 'rootdisk' },
      ]
    : [{ bootOrder: 1, name: 'rootdisk' }];
  const volumes: V1Volume[] = isIso
    ? [
        { dataVolume: { name: bootVolumeName }, name: cdromName },
        { dataVolume: { name: blankVolumeName }, name: 'rootdisk' },
      ]
    : [{ dataVolume: { name: bootVolumeName }, name: 'rootdisk' }];

  return {
    apiVersion: 'kubevirt.io/v1',
    kind: 'VirtualMachine',
    metadata: { name: vmName, namespace: 'test-namespace' },
    spec: {
      dataVolumeTemplates: isIso
        ? [createDVT(bootVolumeName, storage), createDVT(blankVolumeName, storage)]
        : [createDVT(bootVolumeName, storage)],
      template: {
        spec: { domain: { cpu: { cores }, devices: { disks } }, volumes },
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

  it('returns false when the name changed together with the compute configuration', () => {
    expect(isVMNameOnlyChange(createVM('old-vm'), createVM('new-vm', { cores: 4 }))).toBe(false);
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
