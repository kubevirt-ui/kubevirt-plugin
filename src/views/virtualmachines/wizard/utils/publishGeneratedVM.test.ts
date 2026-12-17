import {
  type V1DataVolumeTemplateSpec,
  type V1Disk,
  type V1VirtualMachine,
  type V1Volume,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getDataVolumeTemplates,
  getDisks,
  getVolumes,
} from '@kubevirt-utils/resources/vm/utils/selectors';
import {
  customizeWizardVMSignal,
  setCustomizeWizardVMSignal,
} from '@kubevirt-utils/signals/customizeWizardVMSignal';
import { VMCreationMethod } from '@virtualmachines/wizard/utils/constants';

import {
  type GeneratedVMScope,
  publishGeneratedVM,
  resetGeneratedVMBaseline,
} from './publishGeneratedVM';

jest.mock('@preact/signals-react', () => ({
  signal: jest.fn(() => ({ value: null })),
}));

const ROOT_DISK: V1Disk = { disk: { bus: 'virtio' }, name: 'rootdisk' };
const ROOT_VOLUME: V1Volume = { dataVolume: { name: 'vm-rootdisk' }, name: 'rootdisk' };
const USER_DISK: V1Disk = { disk: { bus: 'virtio' }, name: 'user-disk' };
const USER_VOLUME: V1Volume = { emptyDisk: { capacity: '1Gi' }, name: 'user-disk' };

const SCOPE: GeneratedVMScope = {
  cluster: 'local-cluster',
  creationMethod: VMCreationMethod.INSTANCE_TYPE,
  project: 'test-namespace',
};

const createGeneratedVM = (cores = 2): V1VirtualMachine =>
  ({
    apiVersion: 'kubevirt.io/v1',
    kind: 'VirtualMachine',
    metadata: { name: 'test-vm', namespace: 'test-namespace' },
    spec: {
      template: {
        spec: {
          domain: { cpu: { cores }, devices: { disks: [ROOT_DISK] } },
          volumes: [ROOT_VOLUME],
        },
      },
    },
  }) as V1VirtualMachine;

const createUserCustomizedVM = (cores = 2): V1VirtualMachine => {
  const vm = createGeneratedVM(cores);

  return {
    ...vm,
    spec: {
      ...vm.spec,
      template: {
        ...vm.spec.template,
        spec: {
          ...vm.spec.template.spec,
          domain: {
            ...vm.spec.template.spec.domain,
            devices: { disks: [ROOT_DISK, USER_DISK] },
          },
          volumes: [ROOT_VOLUME, USER_VOLUME],
        },
      },
    },
  };
};

const getCores = (vm: V1VirtualMachine): number => vm.spec.template.spec.domain.cpu.cores;

describe('publishGeneratedVM', () => {
  beforeEach(() => {
    setCustomizeWizardVMSignal(null);
    resetGeneratedVMBaseline();
  });

  it('publishes the generated VM as the draft when there is no draft yet', () => {
    const generatedVM = createGeneratedVM();

    publishGeneratedVM(generatedVM, SCOPE);

    expect(customizeWizardVMSignal.value).toBe(generatedVM);
  });

  it('leaves the draft untouched when the generated VM did not change', () => {
    publishGeneratedVM(createGeneratedVM(), SCOPE);
    const customizedVM = createUserCustomizedVM();
    setCustomizeWizardVMSignal(customizedVM);

    publishGeneratedVM(createGeneratedVM(), SCOPE);

    expect(customizeWizardVMSignal.value).toBe(customizedVM);
    expect(getDisks(customizeWizardVMSignal.value)).toEqual([ROOT_DISK, USER_DISK]);
  });

  it('reconciles a generated change into the draft and preserves a user-added disk', () => {
    publishGeneratedVM(createGeneratedVM(2), SCOPE);
    setCustomizeWizardVMSignal(createUserCustomizedVM(2));

    publishGeneratedVM(createGeneratedVM(8), SCOPE);

    expect(getCores(customizeWizardVMSignal.value)).toBe(8);
    expect(getDisks(customizeWizardVMSignal.value)).toEqual([ROOT_DISK, USER_DISK]);
    expect(getVolumes(customizeWizardVMSignal.value)).toEqual([ROOT_VOLUME, USER_VOLUME]);
  });

  it('uses the latest published VM as the baseline for the next reconciliation', () => {
    publishGeneratedVM(createGeneratedVM(2), SCOPE);
    setCustomizeWizardVMSignal(createUserCustomizedVM(2));
    publishGeneratedVM(createGeneratedVM(8), SCOPE);

    publishGeneratedVM(createGeneratedVM(16), SCOPE);

    expect(getCores(customizeWizardVMSignal.value)).toBe(16);
    expect(getDisks(customizeWizardVMSignal.value)).toEqual([ROOT_DISK, USER_DISK]);
  });

  it('republishes the generated VM when the draft was cleared', () => {
    publishGeneratedVM(createGeneratedVM(), SCOPE);
    setCustomizeWizardVMSignal(null);
    const generatedVM = createGeneratedVM();

    publishGeneratedVM(generatedVM, SCOPE);

    expect(customizeWizardVMSignal.value).toBe(generatedVM);
  });

  it.each<[string, GeneratedVMScope]>([
    ['cluster', { ...SCOPE, cluster: 'other-cluster' }],
    ['project', { ...SCOPE, project: 'other-namespace' }],
    ['creation method', { ...SCOPE, creationMethod: VMCreationMethod.TEMPLATE }],
  ])('resets the draft to the generated VM when the %s changes', (_, nextScope) => {
    publishGeneratedVM(createGeneratedVM(), SCOPE);
    setCustomizeWizardVMSignal(createUserCustomizedVM());
    const generatedVM = createGeneratedVM();

    publishGeneratedVM(generatedVM, nextScope);

    expect(customizeWizardVMSignal.value).toBe(generatedVM);
    expect(getDisks(customizeWizardVMSignal.value)).toEqual([ROOT_DISK]);
  });

  it('resetGeneratedVMBaseline makes the next publish replace the draft', () => {
    publishGeneratedVM(createGeneratedVM(), SCOPE);
    setCustomizeWizardVMSignal(createUserCustomizedVM());

    resetGeneratedVMBaseline();
    const generatedVM = createGeneratedVM();
    publishGeneratedVM(generatedVM, SCOPE);

    expect(customizeWizardVMSignal.value).toBe(generatedVM);
  });
});

describe('publishGeneratedVM Back -> Next (CNV-103382)', () => {
  const CLOUD_INIT_DISK: V1Disk = { disk: { bus: 'virtio' }, name: 'cloudinitdisk' };
  const CUSTOM_DATA_DISK: V1Disk = { disk: { bus: 'virtio' }, name: 'custom-data-disk' };
  const CUSTOM_DATA_VOLUME: V1Volume = { emptyDisk: { capacity: '1Gi' }, name: 'custom-data-disk' };

  const createCloudInitVolume = (password: string): V1Volume => ({
    cloudInitNoCloud: { userData: `#cloud-config\npassword: ${password}` },
    name: 'cloudinitdisk',
  });

  const createGeneratedVMWithCloudInit = (password: string): V1VirtualMachine => {
    const vm = createGeneratedVM();

    return {
      ...vm,
      metadata: { ...vm.metadata, annotations: { description: 'generated description' } },
      spec: {
        template: {
          spec: {
            ...vm.spec.template.spec,
            domain: {
              ...vm.spec.template.spec.domain,
              devices: { disks: [ROOT_DISK, CLOUD_INIT_DISK] },
            },
            volumes: [ROOT_VOLUME, createCloudInitVolume(password)],
          },
        },
      },
    };
  };

  const createCustomizedVM = (password: string): V1VirtualMachine => {
    const vm = createGeneratedVMWithCloudInit(password);

    return {
      ...vm,
      metadata: { ...vm.metadata, annotations: { description: 'user description' } },
      spec: {
        template: {
          spec: {
            ...vm.spec.template.spec,
            domain: {
              ...vm.spec.template.spec.domain,
              devices: { disks: [ROOT_DISK, CLOUD_INIT_DISK, CUSTOM_DATA_DISK] },
            },
            volumes: [ROOT_VOLUME, createCloudInitVolume(password), CUSTOM_DATA_VOLUME],
          },
        },
      },
    };
  };

  beforeEach(() => {
    setCustomizeWizardVMSignal(null);
    resetGeneratedVMBaseline();
  });

  it('keeps custom-data-disk and the description when the regenerated VM is deep-equal', () => {
    publishGeneratedVM(createGeneratedVMWithCloudInit('abcd-efgh-ijkl'), SCOPE);
    const customizedVM = createCustomizedVM('abcd-efgh-ijkl');
    setCustomizeWizardVMSignal(customizedVM);

    // Back -> Next regenerates the VM: a new object reference with identical content.
    publishGeneratedVM(createGeneratedVMWithCloudInit('abcd-efgh-ijkl'), SCOPE);

    expect(customizeWizardVMSignal.value).toBe(customizedVM);
    expect(getDisks(customizeWizardVMSignal.value)).toEqual([
      ROOT_DISK,
      CLOUD_INIT_DISK,
      CUSTOM_DATA_DISK,
    ]);
    expect(getVolumes(customizeWizardVMSignal.value)).toEqual([
      ROOT_VOLUME,
      createCloudInitVolume('abcd-efgh-ijkl'),
      CUSTOM_DATA_VOLUME,
    ]);
    expect(customizeWizardVMSignal.value.metadata.annotations.description).toBe('user description');
  });

  it('keeps custom-data-disk across several consecutive Back -> Next round trips', () => {
    publishGeneratedVM(createGeneratedVMWithCloudInit('abcd-efgh-ijkl'), SCOPE);
    setCustomizeWizardVMSignal(createCustomizedVM('abcd-efgh-ijkl'));

    publishGeneratedVM(createGeneratedVMWithCloudInit('abcd-efgh-ijkl'), SCOPE);
    publishGeneratedVM(createGeneratedVMWithCloudInit('abcd-efgh-ijkl'), SCOPE);
    publishGeneratedVM(createGeneratedVMWithCloudInit('abcd-efgh-ijkl'), SCOPE);

    expect(getDisks(customizeWizardVMSignal.value)).toContainEqual(CUSTOM_DATA_DISK);
    expect(getVolumes(customizeWizardVMSignal.value)).toContainEqual(CUSTOM_DATA_VOLUME);
  });
});

describe('publishGeneratedVM template switch (CNV-103382)', () => {
  const TEMPLATE_SCOPE: GeneratedVMScope = { ...SCOPE, creationMethod: VMCreationMethod.TEMPLATE };
  const ROOTDISK_VOLUME_A: V1Volume = {
    dataVolume: { name: 'template-a-rootdisk' },
    name: 'rootdisk',
  };
  const ROOTDISK_VOLUME_B: V1Volume = {
    dataVolume: { name: 'template-b-rootdisk' },
    name: 'rootdisk',
  };

  const createTemplateVM = (
    templateName: string,
    rootVolume: V1Volume,
    annotations: Record<string, string>,
  ): V1VirtualMachine => {
    const vm = createGeneratedVM();

    return {
      ...vm,
      metadata: {
        ...vm.metadata,
        annotations,
        labels: { 'vm.kubevirt.io/template': templateName },
      },
      spec: {
        dataVolumeTemplates: [
          {
            metadata: { name: rootVolume.dataVolume.name },
            spec: {
              source: {
                pvc: { name: templateName, namespace: 'openshift-virtualization-os-images' },
              },
            },
          },
        ],
        template: {
          spec: { ...vm.spec.template.spec, volumes: [rootVolume] },
        },
      },
    } as V1VirtualMachine;
  };

  beforeEach(() => {
    setCustomizeWizardVMSignal(null);
    resetGeneratedVMBaseline();
  });

  it('preserves the Customization Description and applies the new template', () => {
    const templateAVM = createTemplateVM('template-a', ROOTDISK_VOLUME_A, {
      'template-a-only/annotation': 'a',
    });
    const templateBVM = createTemplateVM('template-b', ROOTDISK_VOLUME_B, {
      'template-b-only/annotation': 'b',
    });

    publishGeneratedVM(templateAVM, TEMPLATE_SCOPE);
    setCustomizeWizardVMSignal({
      ...customizeWizardVMSignal.value,
      metadata: {
        ...customizeWizardVMSignal.value.metadata,
        annotations: {
          ...customizeWizardVMSignal.value.metadata.annotations,
          description: 'user description',
        },
      },
    });

    publishGeneratedVM(templateBVM, TEMPLATE_SCOPE);

    const published = customizeWizardVMSignal.value;
    expect(published.metadata.annotations.description).toBe('user description');
    expect(published.metadata.annotations['template-b-only/annotation']).toBe('b');
    expect(published.metadata.annotations['template-a-only/annotation']).toBeUndefined();
    expect(published.metadata.labels['vm.kubevirt.io/template']).toBe('template-b');
    expect(getVolumes(published)).toEqual([ROOTDISK_VOLUME_B]);
    expect(published.spec.dataVolumeTemplates).toEqual(templateBVM.spec.dataVolumeTemplates);
  });
});

describe('publishGeneratedVM VM rename (CNV-103382)', () => {
  const OLD_NAME = 'old-vm';
  const NEW_NAME = 'new-vm';

  type NamedVMOptions = {
    storage?: string;
    withBootSource?: boolean;
  };

  const getBootVolumeName = (vmName: string): string => `${vmName}-volume`;

  const createBootVolume = (vmName: string): V1Volume => ({
    dataVolume: { name: getBootVolumeName(vmName) },
    name: 'rootdisk',
  });

  const createBootDVT = (vmName: string, storage: string): V1DataVolumeTemplateSpec =>
    ({
      metadata: { name: getBootVolumeName(vmName) },
      spec: { storage: { resources: { requests: { storage } } } },
    }) as V1DataVolumeTemplateSpec;

  // Mirrors the generated storage: the boot DataVolume name derives from the VM name.
  const createNamedVM = (
    vmName: string,
    { storage = '30Gi', withBootSource = true }: NamedVMOptions = {},
  ): V1VirtualMachine =>
    ({
      apiVersion: 'kubevirt.io/v1',
      kind: 'VirtualMachine',
      metadata: { name: vmName, namespace: 'test-namespace' },
      spec: {
        dataVolumeTemplates: withBootSource ? [createBootDVT(vmName, storage)] : [],
        template: {
          spec: {
            domain: { cpu: { cores: 2 }, devices: { disks: withBootSource ? [ROOT_DISK] : [] } },
            volumes: withBootSource ? [createBootVolume(vmName)] : [],
          },
        },
      },
    }) as V1VirtualMachine;

  const addUserDisk = (vm: V1VirtualMachine): V1VirtualMachine => ({
    ...vm,
    spec: {
      ...vm.spec,
      template: {
        ...vm.spec.template,
        spec: {
          ...vm.spec.template.spec,
          domain: {
            ...vm.spec.template.spec.domain,
            devices: { disks: [...getDisks(vm), USER_DISK] },
          },
          volumes: [...getVolumes(vm), USER_VOLUME],
        },
      },
    },
  });

  beforeEach(() => {
    setCustomizeWizardVMSignal(null);
    resetGeneratedVMBaseline();
  });

  it('keeps a user-added disk and renames the generated DataVolume on a name-only change', () => {
    publishGeneratedVM(createNamedVM(OLD_NAME), SCOPE);
    setCustomizeWizardVMSignal(addUserDisk(customizeWizardVMSignal.value));

    publishGeneratedVM(createNamedVM(NEW_NAME), SCOPE);

    const published = customizeWizardVMSignal.value;
    expect(published.metadata.name).toBe(NEW_NAME);
    expect(getDisks(published)).toEqual([ROOT_DISK, USER_DISK]);
    expect(getVolumes(published)).toEqual([createBootVolume(NEW_NAME), USER_VOLUME]);
    expect(getDataVolumeTemplates(published)).toEqual([createBootDVT(NEW_NAME, '30Gi')]);
  });

  it('does not change the draft when the same renamed VM is published again', () => {
    publishGeneratedVM(createNamedVM(OLD_NAME), SCOPE);
    setCustomizeWizardVMSignal(addUserDisk(customizeWizardVMSignal.value));
    publishGeneratedVM(createNamedVM(NEW_NAME), SCOPE);
    const publishedDraft = customizeWizardVMSignal.value;

    publishGeneratedVM(createNamedVM(NEW_NAME), SCOPE);

    expect(customizeWizardVMSignal.value).toBe(publishedDraft);
  });

  it('keeps a user-added disk across consecutive renames', () => {
    publishGeneratedVM(createNamedVM(OLD_NAME), SCOPE);
    setCustomizeWizardVMSignal(addUserDisk(customizeWizardVMSignal.value));

    publishGeneratedVM(createNamedVM(NEW_NAME), SCOPE);
    publishGeneratedVM(createNamedVM('final-vm'), SCOPE);

    const published = customizeWizardVMSignal.value;
    expect(published.metadata.name).toBe('final-vm');
    expect(getDisks(published)).toEqual([ROOT_DISK, USER_DISK]);
    expect(getVolumes(published)).toEqual([createBootVolume('final-vm'), USER_VOLUME]);
  });

  it('replaces storage as a whole when the rename comes with a storage change', () => {
    publishGeneratedVM(createNamedVM(OLD_NAME), SCOPE);
    setCustomizeWizardVMSignal(addUserDisk(customizeWizardVMSignal.value));

    publishGeneratedVM(createNamedVM(NEW_NAME, { storage: '50Gi' }), SCOPE);

    const published = customizeWizardVMSignal.value;
    expect(getDisks(published)).toEqual([ROOT_DISK]);
    expect(getVolumes(published)).toEqual([createBootVolume(NEW_NAME)]);
    expect(getDataVolumeTemplates(published)).toEqual([createBootDVT(NEW_NAME, '50Gi')]);
  });

  it('replaces storage as a whole when the rename comes with the boot source removed', () => {
    publishGeneratedVM(createNamedVM(OLD_NAME), SCOPE);
    setCustomizeWizardVMSignal(addUserDisk(customizeWizardVMSignal.value));

    publishGeneratedVM(createNamedVM(NEW_NAME, { withBootSource: false }), SCOPE);

    const published = customizeWizardVMSignal.value;
    expect(published.metadata.name).toBe(NEW_NAME);
    expect(getDisks(published)).toEqual([]);
    expect(getVolumes(published)).toEqual([]);
    expect(getDataVolumeTemplates(published)).toEqual([]);
  });
});
