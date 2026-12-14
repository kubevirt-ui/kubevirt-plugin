import { produce } from 'immer';
import isEqual from 'lodash/isEqual';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  getDataVolumeTemplates,
  getDisks,
  getInterfaces,
  getNetworks,
  getVolumes,
} from '@kubevirt-utils/resources/vm/utils/selectors';
import { ensurePath } from '@kubevirt-utils/utils/utils';
import { reconcileVMDraftUpdate } from '@virtualmachines/wizard/utils/reconcileVMDraftUpdate';

import { type GeneratedStorage, reconcileGeneratedStorage } from './reconcileGeneratedStorage';

type ReconcileGeneratedVMOptions = {
  isNameChange?: boolean;
  previousRawGeneratedVM?: V1VirtualMachine;
};

type GeneratedVMReconciliation = {
  generatedBaseline: V1VirtualMachine;
  reconciledVM: V1VirtualMachine;
};

const getGeneratedStorage = (vm: V1VirtualMachine): GeneratedStorage => ({
  dataVolumeTemplates: getDataVolumeTemplates(vm),
  disks: getDisks(vm),
  volumes: getVolumes(vm),
});

const getGeneratedNetworking = (vm: V1VirtualMachine): Record<string, unknown> => ({
  interfaces: getInterfaces(vm),
  networks: getNetworks(vm),
});

export const reconcileGeneratedVM = (
  previousGeneratedBaseline: V1VirtualMachine,
  customizedVM: V1VirtualMachine,
  nextGeneratedVM: V1VirtualMachine,
  {
    isNameChange = false,
    previousRawGeneratedVM = previousGeneratedBaseline,
  }: ReconcileGeneratedVMOptions = {},
): GeneratedVMReconciliation => {
  const reconciledVM = reconcileVMDraftUpdate(
    previousGeneratedBaseline,
    customizedVM,
    nextGeneratedVM,
  );

  const storageChanged = !isEqual(
    getGeneratedStorage(previousGeneratedBaseline),
    getGeneratedStorage(nextGeneratedVM),
  );
  const rawGeneratedStorageChanged = !isEqual(
    getGeneratedStorage(previousRawGeneratedVM),
    getGeneratedStorage(nextGeneratedVM),
  );

  const networkingChanged = !isEqual(
    getGeneratedNetworking(previousGeneratedBaseline),
    getGeneratedNetworking(nextGeneratedVM),
  );

  const shouldReconcileStorage = storageChanged && (isNameChange || !rawGeneratedStorageChanged);

  const nextGeneratedStorage = getGeneratedStorage(nextGeneratedVM);
  const storageReconciliation = shouldReconcileStorage
    ? reconcileGeneratedStorage(previousGeneratedBaseline, customizedVM, nextGeneratedVM)
    : { generated: nextGeneratedStorage, reconciled: nextGeneratedStorage };

  const generatedBaseline = shouldReconcileStorage
    ? produce(nextGeneratedVM, (draft) => {
        ensurePath(draft, 'spec.template.spec.domain.devices');
        draft.spec.dataVolumeTemplates = storageReconciliation.generated.dataVolumeTemplates;
        draft.spec.template.spec.domain.devices.disks = storageReconciliation.generated.disks;
        draft.spec.template.spec.volumes = storageReconciliation.generated.volumes;
      })
    : nextGeneratedVM;

  const nextReconciledVM = produce(reconciledVM, (draft) => {
    if (!storageChanged && !networkingChanged) return;

    ensurePath(draft, 'spec.template.spec.domain.devices');

    if (storageChanged) {
      draft.spec.dataVolumeTemplates = storageReconciliation.reconciled.dataVolumeTemplates;
      draft.spec.template.spec.domain.devices.disks = storageReconciliation.reconciled.disks;
      draft.spec.template.spec.volumes = storageReconciliation.reconciled.volumes;
    }

    if (networkingChanged) {
      draft.spec.template.spec.domain.devices.interfaces = getInterfaces(nextGeneratedVM);
      draft.spec.template.spec.networks = getNetworks(nextGeneratedVM);
    }
  });

  return { generatedBaseline, reconciledVM: nextReconciledVM };
};
