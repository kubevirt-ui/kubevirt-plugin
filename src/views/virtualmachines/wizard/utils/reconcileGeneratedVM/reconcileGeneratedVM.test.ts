import produce from 'immer';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getDisks, getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors';

import { reconcileGeneratedVM } from './reconcileGeneratedVM';

const createGeneratedVM = (vmName: string, diskName = 'rootdisk'): V1VirtualMachine => {
  const bootVolumeName = `${vmName}-volume`;

  return {
    apiVersion: 'kubevirt.io/v1',
    kind: 'VirtualMachine',
    metadata: { name: vmName },
    spec: {
      dataVolumeTemplates: [
        {
          metadata: { name: bootVolumeName },
          spec: { source: { blank: {} } },
        },
      ],
      template: {
        spec: {
          domain: {
            devices: {
              disks: [{ bootOrder: 1, name: diskName }],
            },
          },
          volumes: [{ dataVolume: { name: bootVolumeName }, name: diskName }],
        },
      },
    },
  } as V1VirtualMachine;
};

const customizeVM = (vm: V1VirtualMachine): V1VirtualMachine =>
  produce(vm, (draft) => {
    draft.spec.dataVolumeTemplates.push({
      metadata: { name: 'data-disk' },
      spec: { source: { blank: {} } },
    });
    draft.spec.template.spec.domain.devices.disks[0].bootOrder = 2;
    draft.spec.template.spec.domain.devices.disks.push({
      bootOrder: 1,
      name: 'data-disk',
    });
    draft.spec.template.spec.volumes.push({
      dataVolume: { name: 'data-disk' },
      name: 'data-disk',
    });
  });

describe('reconcileGeneratedVM', () => {
  it('updates generated storage references and preserves custom disks and boot order on rename', () => {
    const previousGenerated = createGeneratedVM('old-vm');
    const customized = customizeVM(previousGenerated);
    const nextGenerated = createGeneratedVM('new-vm');

    const { reconciledVM: result } = reconcileGeneratedVM(
      previousGenerated,
      customized,
      nextGenerated,
      {
        isNameChange: true,
      },
    );

    expect(result.metadata.name).toBe('new-vm');
    expect(result.spec.dataVolumeTemplates.map(({ metadata }) => metadata.name)).toEqual([
      'new-vm-volume',
      'data-disk',
    ]);
    expect(getDisks(result)).toEqual([
      { bootOrder: 2, name: 'rootdisk' },
      { bootOrder: 1, name: 'data-disk' },
    ]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: 'new-vm-volume' }, name: 'rootdisk' },
      { dataVolume: { name: 'data-disk' }, name: 'data-disk' },
    ]);
  });

  it('keeps the existing replacement behavior for structural storage changes', () => {
    const previousGenerated = createGeneratedVM('old-vm');
    const customized = customizeVM(previousGenerated);
    const nextGenerated = createGeneratedVM('new-vm');

    const { reconciledVM: result } = reconcileGeneratedVM(
      previousGenerated,
      customized,
      nextGenerated,
    );

    expect(result.spec.dataVolumeTemplates.map(({ metadata }) => metadata.name)).toEqual([
      'new-vm-volume',
    ]);
    expect(getDisks(result)).toEqual([{ bootOrder: 1, name: 'rootdisk' }]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: 'new-vm-volume' }, name: 'rootdisk' },
    ]);
  });

  it('updates the generated DataVolume reference in a renamed volume', () => {
    const previousGenerated = createGeneratedVM('old-vm');
    const customized = produce(previousGenerated, (draft) => {
      draft.spec.template.spec.domain.devices.disks[0].name = 'renamed-root';
      draft.spec.template.spec.volumes[0].name = 'renamed-root';
    });
    const nextGenerated = createGeneratedVM('new-vm');

    const { reconciledVM: result } = reconcileGeneratedVM(
      previousGenerated,
      customized,
      nextGenerated,
      {
        isNameChange: true,
      },
    );

    expect(getDisks(result)).toEqual([{ bootOrder: 1, name: 'renamed-root' }]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: 'new-vm-volume' }, name: 'renamed-root' },
    ]);
  });

  it('keeps generated names when regenerated names collide with custom storage', () => {
    const previousGenerated = createGeneratedVM('old-vm', 'old-vm-disk');
    const customized = produce(previousGenerated, (draft) => {
      draft.spec.dataVolumeTemplates.push({
        metadata: { name: 'new-vm-disk' },
        spec: { source: { blank: {} } },
      });
      draft.spec.template.spec.domain.devices.disks.push({
        bootOrder: 2,
        name: 'new-vm-disk',
      });
      draft.spec.template.spec.volumes.push({
        dataVolume: { name: 'new-vm-disk' },
        name: 'new-vm-disk',
      });
    });
    const nextGenerated = createGeneratedVM('new-vm', 'new-vm-disk');

    const { reconciledVM: result } = reconcileGeneratedVM(
      previousGenerated,
      customized,
      nextGenerated,
      {
        isNameChange: true,
      },
    );

    expect(result.spec.dataVolumeTemplates.map(({ metadata }) => metadata.name)).toEqual([
      'new-vm-volume',
      'new-vm-disk',
    ]);
    expect(getDisks(result)).toEqual([
      { bootOrder: 1, name: 'old-vm-disk' },
      { bootOrder: 2, name: 'new-vm-disk' },
    ]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: 'new-vm-volume' }, name: 'old-vm-disk' },
      { dataVolume: { name: 'new-vm-disk' }, name: 'new-vm-disk' },
    ]);
  });

  it('preserves generated disk identity after a name collision', () => {
    const previousGenerated = createGeneratedVM('old-vm', 'old-vm-cdrom');
    const customized = produce(previousGenerated, (draft) => {
      draft.spec.template.spec.domain.devices.disks.push({
        bootOrder: 2,
        name: 'new-vm-cdrom',
      });
      draft.spec.template.spec.volumes.push({
        name: 'new-vm-cdrom',
        persistentVolumeClaim: { claimName: 'custom-iso' },
      });
    });
    const nextGenerated = createGeneratedVM('new-vm', 'new-vm-cdrom');
    const firstGeneration = reconcileGeneratedVM(previousGenerated, customized, nextGenerated, {
      isNameChange: true,
    });

    const secondGeneration = reconcileGeneratedVM(
      firstGeneration.generatedBaseline,
      firstGeneration.reconciledVM,
      createGeneratedVM('third-vm', 'third-vm-cdrom'),
      { isNameChange: true, previousRawGeneratedVM: nextGenerated },
    );

    expect(getDisks(secondGeneration.reconciledVM)).toEqual([
      { bootOrder: 1, name: 'third-vm-cdrom' },
      { bootOrder: 2, name: 'new-vm-cdrom' },
    ]);
    expect(getVolumes(secondGeneration.reconciledVM)).toEqual([
      { dataVolume: { name: 'third-vm-volume' }, name: 'third-vm-cdrom' },
      {
        name: 'new-vm-cdrom',
        persistentVolumeClaim: { claimName: 'custom-iso' },
      },
    ]);
  });

  it('preserves collision-adjusted storage during same-name regeneration', () => {
    const previousGenerated = createGeneratedVM('old-vm', 'old-vm-cdrom');
    const customized = produce(previousGenerated, (draft) => {
      draft.spec.template.spec.domain.devices.disks.push({
        bootOrder: 2,
        name: 'new-vm-cdrom',
      });
      draft.spec.template.spec.volumes.push({
        name: 'new-vm-cdrom',
        persistentVolumeClaim: { claimName: 'custom-iso' },
      });
    });
    const rawGeneratedVM = createGeneratedVM('new-vm', 'new-vm-cdrom');
    const nameChangeGeneration = reconcileGeneratedVM(
      previousGenerated,
      customized,
      rawGeneratedVM,
      { isNameChange: true },
    );

    const sameNameGeneration = reconcileGeneratedVM(
      nameChangeGeneration.generatedBaseline,
      nameChangeGeneration.reconciledVM,
      rawGeneratedVM,
      { previousRawGeneratedVM: rawGeneratedVM },
    );

    expect(getDisks(sameNameGeneration.reconciledVM)).toEqual([
      { bootOrder: 1, name: 'old-vm-cdrom' },
      { bootOrder: 2, name: 'new-vm-cdrom' },
    ]);
    expect(getVolumes(sameNameGeneration.reconciledVM)).toEqual([
      { dataVolume: { name: 'new-vm-volume' }, name: 'old-vm-cdrom' },
      {
        name: 'new-vm-cdrom',
        persistentVolumeClaim: { claimName: 'custom-iso' },
      },
    ]);
  });

  it('does not confuse a DataVolume reference with a volume name', () => {
    const previousGenerated = createGeneratedVM('old-vm');
    const customized = produce(previousGenerated, (draft) => {
      draft.spec.template.spec.domain.devices.disks.push({
        bootOrder: 2,
        name: 'new-vm-volume',
      });
      draft.spec.template.spec.volumes.push({
        name: 'new-vm-volume',
        persistentVolumeClaim: { claimName: 'custom-disk' },
      });
    });

    const { reconciledVM } = reconcileGeneratedVM(
      previousGenerated,
      customized,
      createGeneratedVM('new-vm'),
      { isNameChange: true },
    );

    expect(getVolumes(reconciledVM)).toEqual([
      { dataVolume: { name: 'new-vm-volume' }, name: 'rootdisk' },
      {
        name: 'new-vm-volume',
        persistentVolumeClaim: { claimName: 'custom-disk' },
      },
    ]);
  });

  it('keeps a generated disk and PVC-backed volume associated after a rename', () => {
    const previousGenerated = createGeneratedVM('old-vm', 'old-vm-cdrom');
    const customized = produce(previousGenerated, (draft) => {
      draft.spec.dataVolumeTemplates = [];
      draft.spec.template.spec.volumes[0] = {
        name: 'old-vm-cdrom',
        persistentVolumeClaim: { claimName: 'selected-iso' },
      };
    });

    const { reconciledVM } = reconcileGeneratedVM(
      previousGenerated,
      customized,
      createGeneratedVM('new-vm', 'new-vm-cdrom'),
      { isNameChange: true },
    );

    expect(getDisks(reconciledVM)).toEqual([{ bootOrder: 1, name: 'new-vm-cdrom' }]);
    expect(getVolumes(reconciledVM)).toEqual([
      {
        name: 'new-vm-cdrom',
        persistentVolumeClaim: { claimName: 'selected-iso' },
      },
    ]);
  });
});
