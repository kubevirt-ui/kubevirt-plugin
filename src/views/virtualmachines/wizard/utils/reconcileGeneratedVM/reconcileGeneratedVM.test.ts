import {
  type V1DataVolumeTemplateSpec,
  type V1Disk,
  type V1Interface,
  type V1Network,
  type V1VirtualMachine,
  type V1Volume,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getDisks,
  getInterfaces,
  getNetworks,
  getVolumes,
} from '@kubevirt-utils/resources/vm/utils/selectors';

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
