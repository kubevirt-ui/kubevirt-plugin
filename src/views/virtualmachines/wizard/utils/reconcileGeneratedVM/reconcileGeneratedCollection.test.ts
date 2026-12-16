import { reconcileGeneratedCollection } from './reconcileGeneratedCollection';

type Disk = {
  bootOrder: number;
  name: string;
};

const getName = (disk: Disk): string => disk.name;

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
      reconcileGeneratedCollection(previousGenerated, customized, nextGenerated, getName),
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
      reconcileGeneratedCollection(previousGenerated, customized, nextGenerated, getName),
    ).toBe(customized);
  });

  it('keeps the previous generated name when the next name collides with a custom resource', () => {
    const previousGenerated: Disk[] = [{ bootOrder: 1, name: 'old-vm-cdrom' }];
    const customized: Disk[] = [
      { bootOrder: 1, name: 'old-vm-cdrom' },
      { bootOrder: 2, name: 'new-vm-cdrom' },
    ];
    const nextGenerated: Disk[] = [{ bootOrder: 1, name: 'new-vm-cdrom' }];

    expect(
      reconcileGeneratedCollection(previousGenerated, customized, nextGenerated, getName),
    ).toEqual(customized);
  });
});
