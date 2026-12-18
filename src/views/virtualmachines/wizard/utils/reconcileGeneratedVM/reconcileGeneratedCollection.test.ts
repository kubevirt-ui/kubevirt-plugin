import { reconcileGeneratedCollection } from './reconcileGeneratedCollection';

type Disk = {
  bootOrder: number;
  name: string;
};

const getName = (disk: Disk): string => disk.name;
const getResourceKeys = (disk: Disk): { primary: string } => ({ primary: getName(disk) });
const retainName = (previousGenerated: Disk, nextGenerated: Disk): Disk => ({
  ...nextGenerated,
  name: previousGenerated.name,
});

describe('reconcileGeneratedCollection', () => {
  it('renames a generated disk while preserving customized boot order and user disks', () => {
    const previousGenerated: Disk[] = [
      { bootOrder: 2, name: 'old-vm-cdrom' },
      { bootOrder: 1, name: 'rootdisk' },
    ];
    const customized: Disk[] = [
      { bootOrder: 1, name: 'old-vm-cdrom' },
      { bootOrder: 2, name: 'rootdisk' },
      { bootOrder: 3, name: 'data-disk' },
    ];
    const nextGenerated: Disk[] = [
      { bootOrder: 2, name: 'new-vm-cdrom' },
      { bootOrder: 1, name: 'rootdisk' },
    ];

    expect(
      reconcileGeneratedCollection(
        previousGenerated,
        customized,
        nextGenerated,
        getResourceKeys,
        retainName,
      ).reconciled,
    ).toEqual([
      { bootOrder: 1, name: 'new-vm-cdrom' },
      { bootOrder: 2, name: 'rootdisk' },
      { bootOrder: 3, name: 'data-disk' },
    ]);
  });

  it('preserves the customized collection if name-only regeneration changes its structure', () => {
    const previousGenerated: Disk[] = [{ bootOrder: 1, name: 'rootdisk' }];
    const customized: Disk[] = [
      { bootOrder: 1, name: 'rootdisk' },
      { bootOrder: 2, name: 'data-disk' },
    ];
    const nextGenerated: Disk[] = [
      { bootOrder: 1, name: 'rootdisk' },
      { bootOrder: 2, name: 'generated-disk' },
    ];

    expect(
      reconcileGeneratedCollection(
        previousGenerated,
        customized,
        nextGenerated,
        getResourceKeys,
        retainName,
      ).reconciled,
    ).toBe(customized);
  });

  it('keeps the previous generated name when the next name collides with a custom resource', () => {
    const previousGenerated: Disk[] = [{ bootOrder: 1, name: 'old-vm-cdrom' }];
    const customized: Disk[] = [
      { bootOrder: 1, name: 'old-vm-cdrom' },
      { bootOrder: 2, name: 'new-vm-cdrom' },
    ];
    const nextGenerated: Disk[] = [{ bootOrder: 1, name: 'new-vm-cdrom' }];

    const result = reconcileGeneratedCollection(
      previousGenerated,
      customized,
      nextGenerated,
      getResourceKeys,
      retainName,
    );

    expect(result.reconciled).toEqual(customized);
    expect(result.generated).toEqual(previousGenerated);
  });

  it('checks collisions for generated resources without a customized match', () => {
    const previousGenerated: Disk[] = [{ bootOrder: 1, name: 'old-vm-cdrom' }];
    const customized: Disk[] = [
      { bootOrder: 1, name: 'renamed-cdrom' },
      { bootOrder: 2, name: 'new-vm-cdrom' },
    ];
    const nextGenerated: Disk[] = [{ bootOrder: 1, name: 'new-vm-cdrom' }];

    const result = reconcileGeneratedCollection(
      previousGenerated,
      customized,
      nextGenerated,
      getResourceKeys,
      retainName,
    );

    expect(result.reconciled).toEqual(customized);
    expect(result.generated).toEqual(previousGenerated);
  });
});
