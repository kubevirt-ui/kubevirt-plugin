import {
  type V1DataVolumeTemplateSpec,
  type V1Disk,
  type V1Interface,
  type V1Network,
  type V1VirtualMachine,
  type V1Volume,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getDataVolumeTemplates,
  getDisks,
  getInterfaces,
  getNetworks,
  getVolumes,
} from '@kubevirt-utils/resources/vm/utils/selectors';

import { isVMNameOnlyChange } from './isVMNameOnlyChange';
import { reconcileGeneratedVM } from './reconcileGeneratedVM';

type VMFixtureOptions = {
  annotations?: Record<string, string>;
  cores?: number;
  dataVolumeTemplates?: V1DataVolumeTemplateSpec[];
  disks?: V1Disk[];
  interfaces?: V1Interface[];
  labels?: Record<string, string>;
  networks?: V1Network[];
  volumes?: V1Volume[];
};

const ROOT_DISK: V1Disk = { disk: { bus: 'virtio' }, name: 'rootdisk' };
const ROOT_VOLUME: V1Volume = { dataVolume: { name: 'vm-rootdisk' }, name: 'rootdisk' };
const CLOUD_INIT_DISK: V1Disk = { disk: { bus: 'virtio' }, name: 'cloudinitdisk' };
const CLOUD_INIT_VOLUME: V1Volume = {
  cloudInitNoCloud: { userData: '#cloud-config' },
  name: 'cloudinitdisk',
};
const USER_DISK: V1Disk = { disk: { bus: 'virtio' }, name: 'user-disk' };
const USER_VOLUME: V1Volume = { emptyDisk: { capacity: '1Gi' }, name: 'user-disk' };

const DEFAULT_INTERFACE: V1Interface = { masquerade: {}, name: 'default' };
const DEFAULT_NETWORK: V1Network = { name: 'default', pod: {} };
const SECONDARY_INTERFACE: V1Interface = { bridge: {}, name: 'secondary' };
const SECONDARY_NETWORK: V1Network = { multus: { networkName: 'nad' }, name: 'secondary' };
const USER_INTERFACE: V1Interface = { bridge: {}, name: 'user-nic' };
const USER_NETWORK: V1Network = { multus: { networkName: 'user-nad' }, name: 'user-nic' };

const createDataVolumeTemplate = (size: string): V1DataVolumeTemplateSpec =>
  ({
    metadata: { name: 'vm-rootdisk' },
    spec: { storage: { resources: { requests: { storage: size } } } },
  }) as V1DataVolumeTemplateSpec;

const createVM = ({
  annotations = { 'generated-annotation': 'initial' },
  cores = 2,
  dataVolumeTemplates = [createDataVolumeTemplate('30Gi')],
  disks = [ROOT_DISK],
  interfaces = [DEFAULT_INTERFACE],
  labels = { app: 'generated' },
  networks = [DEFAULT_NETWORK],
  volumes = [ROOT_VOLUME],
}: VMFixtureOptions = {}): V1VirtualMachine =>
  ({
    apiVersion: 'kubevirt.io/v1',
    kind: 'VirtualMachine',
    metadata: { annotations, labels, name: 'test-vm', namespace: 'test-namespace' },
    spec: {
      dataVolumeTemplates,
      template: {
        spec: {
          domain: {
            cpu: { cores },
            devices: { disks, interfaces },
          },
          networks,
          volumes,
        },
      },
    },
  }) as V1VirtualMachine;

const getCores = (vm: V1VirtualMachine): number => vm.spec.template.spec.domain.cpu.cores;

describe('reconcileGeneratedVM', () => {
  describe('user-only edits', () => {
    it('preserves user edits when the generated VM did not change', () => {
      const previousGeneratedVM = createVM();
      const customizedVM = createVM({
        annotations: { 'generated-annotation': 'initial', 'user-annotation': 'custom' },
        cores: 4,
        labels: { app: 'generated', 'user-label': 'custom' },
      });
      const nextGeneratedVM = createVM();

      expect(reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM)).toEqual(
        customizedVM,
      );
    });

    it('adopts generated changes for fields the user did not touch', () => {
      const previousGeneratedVM = createVM();
      const customizedVM = createVM();
      const nextGeneratedVM = createVM({ cores: 8 });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(getCores(result)).toBe(8);
    });

    it('keeps user edits to unrelated fields while applying a generated change', () => {
      const previousGeneratedVM = createVM();
      const customizedVM = createVM({ labels: { app: 'generated', 'user-label': 'custom' } });
      const nextGeneratedVM = createVM({ cores: 8 });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(getCores(result)).toBe(8);
      expect(result.metadata.labels).toEqual({ app: 'generated', 'user-label': 'custom' });
    });
  });

  describe('conflicts', () => {
    it('lets the generated value win when both the user and the generator changed a field', () => {
      const previousGeneratedVM = createVM({ cores: 2 });
      const customizedVM = createVM({ cores: 4 });
      const nextGeneratedVM = createVM({ cores: 8 });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(getCores(result)).toBe(8);
    });

    it('lets the generated label win when both sides changed the same label', () => {
      const previousGeneratedVM = createVM({ labels: { app: 'generated' } });
      const customizedVM = createVM({ labels: { app: 'custom' } });
      const nextGeneratedVM = createVM({ labels: { app: 'regenerated' } });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(result.metadata.labels).toEqual({ app: 'regenerated' });
    });

    it('keeps the user label when only the user changed it', () => {
      const previousGeneratedVM = createVM({ labels: { app: 'generated' } });
      const customizedVM = createVM({ labels: { app: 'custom' } });
      const nextGeneratedVM = createVM({ cores: 8, labels: { app: 'generated' } });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(result.metadata.labels).toEqual({ app: 'custom' });
      expect(getCores(result)).toBe(8);
    });
  });

  describe('metadata reconciliation', () => {
    it('applies generated annotation changes and removals while keeping user annotations', () => {
      const previousGeneratedVM = createVM({
        annotations: { 'generated-annotation': 'initial', 'stale-annotation': 'stale' },
      });
      const customizedVM = createVM({
        annotations: {
          'generated-annotation': 'initial',
          'stale-annotation': 'stale',
          'user-annotation': 'custom',
        },
      });
      const nextGeneratedVM = createVM({ annotations: { 'generated-annotation': 'updated' } });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(result.metadata.annotations).toEqual({
        'generated-annotation': 'updated',
        'user-annotation': 'custom',
      });
    });

    it('applies generated label additions while keeping user labels', () => {
      const previousGeneratedVM = createVM({ labels: { app: 'generated' } });
      const customizedVM = createVM({ labels: { app: 'generated', 'user-label': 'custom' } });
      const nextGeneratedVM = createVM({ labels: { app: 'generated', 'new-label': 'added' } });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(result.metadata.labels).toEqual({
        app: 'generated',
        'new-label': 'added',
        'user-label': 'custom',
      });
    });
  });

  describe('storage', () => {
    it('preserves a user-added disk when generated storage did not change', () => {
      const previousGeneratedVM = createVM();
      const customizedVM = createVM({
        disks: [ROOT_DISK, USER_DISK],
        volumes: [ROOT_VOLUME, USER_VOLUME],
      });
      const nextGeneratedVM = createVM({ cores: 8 });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(getCores(result)).toBe(8);
      expect(getDisks(result)).toEqual([ROOT_DISK, USER_DISK]);
      expect(getVolumes(result)).toEqual([ROOT_VOLUME, USER_VOLUME]);
    });

    it('replaces storage as a whole group when generated storage changed', () => {
      const previousGeneratedVM = createVM();
      const customizedVM = createVM({
        disks: [ROOT_DISK, USER_DISK],
        volumes: [ROOT_VOLUME, USER_VOLUME],
      });
      const nextGeneratedVM = createVM({
        dataVolumeTemplates: [createDataVolumeTemplate('50Gi')],
        disks: [ROOT_DISK, CLOUD_INIT_DISK],
        volumes: [ROOT_VOLUME, CLOUD_INIT_VOLUME],
      });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(getDisks(result)).toEqual([ROOT_DISK, CLOUD_INIT_DISK]);
      expect(getVolumes(result)).toEqual([ROOT_VOLUME, CLOUD_INIT_VOLUME]);
      expect(result.spec.dataVolumeTemplates).toEqual([createDataVolumeTemplate('50Gi')]);
    });

    it('keeps user-added NICs when only generated storage changed', () => {
      const previousGeneratedVM = createVM();
      const customizedVM = createVM({
        interfaces: [DEFAULT_INTERFACE, USER_INTERFACE],
        networks: [DEFAULT_NETWORK, USER_NETWORK],
      });
      const nextGeneratedVM = createVM({
        disks: [ROOT_DISK, CLOUD_INIT_DISK],
        volumes: [ROOT_VOLUME, CLOUD_INIT_VOLUME],
      });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(getDisks(result)).toEqual([ROOT_DISK, CLOUD_INIT_DISK]);
      expect(getInterfaces(result)).toEqual([DEFAULT_INTERFACE, USER_INTERFACE]);
      expect(getNetworks(result)).toEqual([DEFAULT_NETWORK, USER_NETWORK]);
    });
  });

  describe('networking', () => {
    it('preserves a user-added NIC when generated networking did not change', () => {
      const previousGeneratedVM = createVM();
      const customizedVM = createVM({
        interfaces: [DEFAULT_INTERFACE, USER_INTERFACE],
        networks: [DEFAULT_NETWORK, USER_NETWORK],
      });
      const nextGeneratedVM = createVM({ cores: 8 });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(getCores(result)).toBe(8);
      expect(getInterfaces(result)).toEqual([DEFAULT_INTERFACE, USER_INTERFACE]);
      expect(getNetworks(result)).toEqual([DEFAULT_NETWORK, USER_NETWORK]);
    });

    it('replaces networking as a whole group when generated networking changed', () => {
      const previousGeneratedVM = createVM();
      const customizedVM = createVM({
        interfaces: [DEFAULT_INTERFACE, USER_INTERFACE],
        networks: [DEFAULT_NETWORK, USER_NETWORK],
      });
      const nextGeneratedVM = createVM({
        interfaces: [DEFAULT_INTERFACE, SECONDARY_INTERFACE],
        networks: [DEFAULT_NETWORK, SECONDARY_NETWORK],
      });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(getInterfaces(result)).toEqual([DEFAULT_INTERFACE, SECONDARY_INTERFACE]);
      expect(getNetworks(result)).toEqual([DEFAULT_NETWORK, SECONDARY_NETWORK]);
    });

    it('keeps user-added disks when only generated networking changed', () => {
      const previousGeneratedVM = createVM();
      const customizedVM = createVM({
        disks: [ROOT_DISK, USER_DISK],
        volumes: [ROOT_VOLUME, USER_VOLUME],
      });
      const nextGeneratedVM = createVM({
        interfaces: [DEFAULT_INTERFACE, SECONDARY_INTERFACE],
        networks: [DEFAULT_NETWORK, SECONDARY_NETWORK],
      });

      const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

      expect(getDisks(result)).toEqual([ROOT_DISK, USER_DISK]);
      expect(getVolumes(result)).toEqual([ROOT_VOLUME, USER_VOLUME]);
      expect(getInterfaces(result)).toEqual([DEFAULT_INTERFACE, SECONDARY_INTERFACE]);
    });
  });

  it('does not mutate any of its inputs', () => {
    const previousGeneratedVM = createVM();
    const customizedVM = createVM({
      disks: [ROOT_DISK, USER_DISK],
      volumes: [ROOT_VOLUME, USER_VOLUME],
    });
    const nextGeneratedVM = createVM({
      cores: 8,
      interfaces: [DEFAULT_INTERFACE, SECONDARY_INTERFACE],
      networks: [DEFAULT_NETWORK, SECONDARY_NETWORK],
    });
    const inputs = [previousGeneratedVM, customizedVM, nextGeneratedVM];
    const snapshots = inputs.map((vm) => JSON.stringify(vm));

    reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

    expect(inputs.map((vm) => JSON.stringify(vm))).toEqual(snapshots);
  });
});

describe('reconcileGeneratedVM name-only change (CNV-103382)', () => {
  const OLD_NAME = 'old-vm';
  const NEW_NAME = 'new-vm';

  type NamedVMOptions = {
    cores?: number;
    description?: string;
    disks?: V1Disk[];
    hasBootSource?: boolean;
    isIso?: boolean;
    storage?: string;
    volumes?: V1Volume[];
  };

  const getCdromName = (vmName: string): string => `${vmName}-cdrom-iso`;
  const getBootVolumeName = (vmName: string): string => `${vmName}-volume`;
  const getBlankVolumeName = (vmName: string): string => `${vmName}-volume-blank`;

  const createDVT = (dataVolumeName: string, storage = '30Gi'): V1DataVolumeTemplateSpec =>
    ({
      metadata: { name: dataVolumeName },
      spec: { storage: { resources: { requests: { storage } } } },
    }) as V1DataVolumeTemplateSpec;

  const createGeneratedDisks = (vmName: string, isIso: boolean): V1Disk[] =>
    isIso
      ? [
          { bootOrder: 2, cdrom: { bus: 'sata' }, name: getCdromName(vmName) },
          { bootOrder: 1, name: 'rootdisk' },
        ]
      : [{ bootOrder: 1, name: 'rootdisk' }];

  const createGeneratedVolumes = (vmName: string, isIso: boolean): V1Volume[] =>
    isIso
      ? [
          { dataVolume: { name: getBootVolumeName(vmName) }, name: getCdromName(vmName) },
          { dataVolume: { name: getBlankVolumeName(vmName) }, name: 'rootdisk' },
        ]
      : [{ dataVolume: { name: getBootVolumeName(vmName) }, name: 'rootdisk' }];

  // Mirrors the generated storage: DataVolume and CD-ROM names derive from the VM name.
  // Without a boot source (e.g. after a Guest OS reset) the generator emits no storage at all.
  const createNamedVM = (
    vmName: string,
    {
      cores = 2,
      description,
      disks = [],
      hasBootSource = true,
      isIso = false,
      storage = '30Gi',
      volumes = [],
    }: NamedVMOptions = {},
  ): V1VirtualMachine => {
    const generatedDisks = hasBootSource ? createGeneratedDisks(vmName, isIso) : [];
    const generatedVolumes = hasBootSource ? createGeneratedVolumes(vmName, isIso) : [];
    const generatedTemplates = [
      ...(hasBootSource ? [createDVT(getBootVolumeName(vmName), storage)] : []),
      ...(hasBootSource && isIso ? [createDVT(getBlankVolumeName(vmName), storage)] : []),
    ];

    return {
      apiVersion: 'kubevirt.io/v1',
      kind: 'VirtualMachine',
      metadata: {
        ...(description && { annotations: { description } }),
        name: vmName,
        namespace: 'test-namespace',
      },
      spec: {
        dataVolumeTemplates: generatedTemplates,
        template: {
          spec: {
            domain: {
              cpu: { cores },
              devices: { disks: [...generatedDisks, ...disks] },
            },
            volumes: [...generatedVolumes, ...volumes],
          },
        },
      },
    } as V1VirtualMachine;
  };

  const rename = (
    previousGeneratedVM: V1VirtualMachine,
    customizedVM: V1VirtualMachine,
    nextGeneratedVM: V1VirtualMachine,
  ): V1VirtualMachine =>
    reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM, {
      isNameChange: true,
    });

  // Reconciles the way publishGeneratedVM does: the name-only gate decides the reconciliation mode.
  const reconcileAsPublished = (
    previousGeneratedVM: V1VirtualMachine,
    customizedVM: V1VirtualMachine,
    nextGeneratedVM: V1VirtualMachine,
  ): V1VirtualMachine =>
    reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM, {
      isNameChange: isVMNameOnlyChange(previousGeneratedVM, nextGeneratedVM),
    });

  it('keeps a custom disk and volume and renames the generated root disk DataVolume', () => {
    const customOptions = { disks: [USER_DISK], volumes: [USER_VOLUME] };

    const result = rename(
      createNamedVM(OLD_NAME),
      createNamedVM(OLD_NAME, customOptions),
      createNamedVM(NEW_NAME),
    );

    expect(result.metadata.name).toBe(NEW_NAME);
    expect(getDataVolumeTemplates(result)).toEqual([createDVT(getBootVolumeName(NEW_NAME))]);
    expect(getDisks(result)).toEqual([{ bootOrder: 1, name: 'rootdisk' }, USER_DISK]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: getBootVolumeName(NEW_NAME) }, name: 'rootdisk' },
      USER_VOLUME,
    ]);
  });

  it('keeps user edits to a generated disk while renaming', () => {
    const editedRootDisk: V1Disk = { bootOrder: 3, disk: { bus: 'sata' }, name: 'rootdisk' };
    const customizedVM = createNamedVM(OLD_NAME);
    customizedVM.spec.template.spec.domain.devices.disks = [editedRootDisk, USER_DISK];
    customizedVM.spec.template.spec.volumes.push(USER_VOLUME);

    const result = rename(createNamedVM(OLD_NAME), customizedVM, createNamedVM(NEW_NAME));

    expect(getDisks(result)).toEqual([editedRootDisk, USER_DISK]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: getBootVolumeName(NEW_NAME) }, name: 'rootdisk' },
      USER_VOLUME,
    ]);
  });

  it('renames the generated CD-ROM disk, its volume and the blank DataVolume for ISO boot', () => {
    const customOptions = { disks: [USER_DISK], isIso: true, volumes: [USER_VOLUME] };

    const result = rename(
      createNamedVM(OLD_NAME, { isIso: true }),
      createNamedVM(OLD_NAME, customOptions),
      createNamedVM(NEW_NAME, { isIso: true }),
    );

    expect(getDataVolumeTemplates(result).map((template) => template.metadata.name)).toEqual([
      getBootVolumeName(NEW_NAME),
      getBlankVolumeName(NEW_NAME),
    ]);
    expect(getDisks(result)).toEqual([
      { bootOrder: 2, cdrom: { bus: 'sata' }, name: getCdromName(NEW_NAME) },
      { bootOrder: 1, name: 'rootdisk' },
      USER_DISK,
    ]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: getBootVolumeName(NEW_NAME) }, name: getCdromName(NEW_NAME) },
      { dataVolume: { name: getBlankVolumeName(NEW_NAME) }, name: 'rootdisk' },
      USER_VOLUME,
    ]);
  });

  it('keeps the previous generated name when a user volume already uses the renamed one', () => {
    const userCdromDisk: V1Disk = { disk: { bus: 'virtio' }, name: getCdromName(NEW_NAME) };
    const userCdromVolume: V1Volume = {
      emptyDisk: { capacity: '1Gi' },
      name: getCdromName(NEW_NAME),
    };
    const customOptions = { disks: [userCdromDisk], isIso: true, volumes: [userCdromVolume] };

    const result = rename(
      createNamedVM(OLD_NAME, { isIso: true }),
      createNamedVM(OLD_NAME, customOptions),
      createNamedVM(NEW_NAME, { isIso: true }),
    );

    expect(getDisks(result)).toEqual([
      { bootOrder: 2, cdrom: { bus: 'sata' }, name: getCdromName(OLD_NAME) },
      { bootOrder: 1, name: 'rootdisk' },
      userCdromDisk,
    ]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: getBootVolumeName(NEW_NAME) }, name: getCdromName(OLD_NAME) },
      { dataVolume: { name: getBlankVolumeName(NEW_NAME) }, name: 'rootdisk' },
      userCdromVolume,
    ]);
  });

  it('replaces storage as a whole group unless the rename is flagged as name-only', () => {
    const customOptions = { disks: [USER_DISK], volumes: [USER_VOLUME] };

    const result = reconcileGeneratedVM(
      createNamedVM(OLD_NAME),
      createNamedVM(OLD_NAME, customOptions),
      createNamedVM(NEW_NAME),
    );

    expect(getDisks(result)).toEqual([{ bootOrder: 1, name: 'rootdisk' }]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: getBootVolumeName(NEW_NAME) }, name: 'rootdisk' },
    ]);
  });

  it('replaces storage as a whole group when the boot source was removed', () => {
    const previousGeneratedVM = createNamedVM(OLD_NAME);
    const customizedVM = createNamedVM(OLD_NAME, { disks: [USER_DISK], volumes: [USER_VOLUME] });
    const nextGeneratedVM = createNamedVM(NEW_NAME);
    nextGeneratedVM.spec.dataVolumeTemplates = [];
    nextGeneratedVM.spec.template.spec.domain.devices.disks = [];
    nextGeneratedVM.spec.template.spec.volumes = [];

    const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM);

    expect(getDataVolumeTemplates(result)).toEqual([]);
    expect(getDisks(result)).toEqual([]);
    expect(getVolumes(result)).toEqual([]);
  });

  it('resets storage when the generated root disk is emptied (Guest OS reset)', () => {
    const previousGeneratedVM = createNamedVM(OLD_NAME);
    const customizedVM = createNamedVM(OLD_NAME, { disks: [USER_DISK], volumes: [USER_VOLUME] });
    const nextGeneratedVM = createNamedVM(OLD_NAME);
    nextGeneratedVM.spec.dataVolumeTemplates = [];
    nextGeneratedVM.spec.template.spec.domain.devices.disks = [];
    nextGeneratedVM.spec.template.spec.volumes = [];

    const result = reconcileGeneratedVM(previousGeneratedVM, customizedVM, nextGeneratedVM, {
      isNameChange: false,
    });

    expect(getDataVolumeTemplates(result)).toEqual([]);
    expect(getDisks(result)).toEqual([]);
    expect(getVolumes(result)).toEqual([]);
  });

  it('keeps a custom disk when the rename comes with a description change', () => {
    const customOptions = {
      description: 'user description',
      disks: [USER_DISK],
      volumes: [USER_VOLUME],
    };

    const result = reconcileAsPublished(
      createNamedVM(OLD_NAME),
      createNamedVM(OLD_NAME, customOptions),
      createNamedVM(NEW_NAME, { description: 'user description' }),
    );

    expect(result.metadata.name).toBe(NEW_NAME);
    expect(result.metadata.annotations.description).toBe('user description');
    expect(getDisks(result)).toEqual([{ bootOrder: 1, name: 'rootdisk' }, USER_DISK]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: getBootVolumeName(NEW_NAME) }, name: 'rootdisk' },
      USER_VOLUME,
    ]);
  });

  it('keeps a custom disk when the rename comes with a compute change', () => {
    const customOptions = { disks: [USER_DISK], volumes: [USER_VOLUME] };

    const result = reconcileAsPublished(
      createNamedVM(OLD_NAME),
      createNamedVM(OLD_NAME, customOptions),
      createNamedVM(NEW_NAME, { cores: 4 }),
    );

    expect(getCores(result)).toBe(4);
    expect(getDataVolumeTemplates(result)).toEqual([createDVT(getBootVolumeName(NEW_NAME))]);
    expect(getDisks(result)).toEqual([{ bootOrder: 1, name: 'rootdisk' }, USER_DISK]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: getBootVolumeName(NEW_NAME) }, name: 'rootdisk' },
      USER_VOLUME,
    ]);
  });

  it('keeps a user-edited DataVolumeTemplate size while renaming the DataVolume', () => {
    const customizedVM = createNamedVM(OLD_NAME, {
      disks: [USER_DISK],
      storage: '50Gi',
      volumes: [USER_VOLUME],
    });

    const result = reconcileAsPublished(
      createNamedVM(OLD_NAME),
      customizedVM,
      createNamedVM(NEW_NAME),
    );

    expect(getDataVolumeTemplates(result)).toEqual([
      createDVT(getBootVolumeName(NEW_NAME), '50Gi'),
    ]);
    expect(getDisks(result)).toEqual([{ bootOrder: 1, name: 'rootdisk' }, USER_DISK]);
    expect(getVolumes(result)).toEqual([
      { dataVolume: { name: getBootVolumeName(NEW_NAME) }, name: 'rootdisk' },
      USER_VOLUME,
    ]);
  });

  it('replaces storage as a whole on a Guest OS reset and a later boot source reselect', () => {
    const baselineVM = createNamedVM(OLD_NAME);
    const customizedVM = createNamedVM(OLD_NAME, { disks: [USER_DISK], volumes: [USER_VOLUME] });
    const resetVM = createNamedVM(NEW_NAME, { hasBootSource: false });

    // #5358: changing the Guest OS clears the selected boot volume, so no storage is generated.
    const afterReset = reconcileAsPublished(baselineVM, customizedVM, resetVM);

    expect(isVMNameOnlyChange(baselineVM, resetVM)).toBe(false);
    expect(afterReset.metadata.name).toBe(NEW_NAME);
    expect(getDataVolumeTemplates(afterReset)).toEqual([]);
    expect(getDisks(afterReset)).toEqual([]);
    expect(getVolumes(afterReset)).toEqual([]);

    const reselectedVM = createNamedVM(NEW_NAME);
    const afterReselect = reconcileAsPublished(resetVM, afterReset, reselectedVM);

    expect(getDataVolumeTemplates(afterReselect)).toEqual([
      createDVT(getBootVolumeName(NEW_NAME)),
    ]);
    expect(getDisks(afterReselect)).toEqual([{ bootOrder: 1, name: 'rootdisk' }]);
    expect(getVolumes(afterReselect)).toEqual([
      { dataVolume: { name: getBootVolumeName(NEW_NAME) }, name: 'rootdisk' },
    ]);
  });

  it('does not mutate any of its inputs when reconciling a rename', () => {
    const previousGeneratedVM = createNamedVM(OLD_NAME);
    const customizedVM = createNamedVM(OLD_NAME, { disks: [USER_DISK], volumes: [USER_VOLUME] });
    const nextGeneratedVM = createNamedVM(NEW_NAME);
    const inputs = [previousGeneratedVM, customizedVM, nextGeneratedVM];
    const snapshots = inputs.map((vm) => JSON.stringify(vm));

    rename(previousGeneratedVM, customizedVM, nextGeneratedVM);

    expect(inputs.map((vm) => JSON.stringify(vm))).toEqual(snapshots);
  });
});
