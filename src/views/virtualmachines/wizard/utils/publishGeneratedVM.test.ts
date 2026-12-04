import {
  type V1Disk,
  type V1VirtualMachine,
  type V1Volume,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getDisks, getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors';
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
