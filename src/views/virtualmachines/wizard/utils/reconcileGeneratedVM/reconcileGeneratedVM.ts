// @ai-rules:
// 1. [Constraint]: A change to generated storage or networking replaces the whole group
//    (including user additions), because the generator owns those groups. The only exception is a
//    name-only VM change (isNameChange), where generated resources are renamed in place and
//    reconciled per item, so user-added disks and user edits to generated disks survive.
// 2. [Gotcha]: isNameChange must come from isVMNameOnlyChange. Never pass true when the generated
//    VM changed structurally (e.g. boot source removed or Guest OS reset), otherwise stale
//    generated storage is kept.
// 3. [Pattern]: Networking is always replaced as a whole group when it changed.
import { produce } from 'immer';
import isEqual from 'lodash/isEqual';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName } from '@kubevirt-utils/resources/shared';
import {
  getDataVolumeTemplates,
  getDisks,
  getInterfaces,
  getNetworks,
  getVolumes,
} from '@kubevirt-utils/resources/vm/utils/selectors';
import { ensurePath } from '@kubevirt-utils/utils/utils';
import { reconcileVMDraftUpdate } from '@virtualmachines/wizard/utils/reconcileVMDraftUpdate';

import { getResourceName } from './getResourceName';
import { reconcileGeneratedVolumes } from './reconcileGeneratedVolumes';
import { reconcileVMCollection } from './reconcileVMCollection';

type ReconcileGeneratedVMOptions = {
  isNameChange?: boolean;
};

const getGeneratedStorage = (vm: V1VirtualMachine): Record<string, unknown> => ({
  dataVolumeTemplates: getDataVolumeTemplates(vm),
  disks: getDisks(vm),
  volumes: getVolumes(vm),
});

const getGeneratedNetworking = (vm: V1VirtualMachine): Record<string, unknown> => ({
  interfaces: getInterfaces(vm),
  networks: getNetworks(vm),
});

export const reconcileGeneratedVM = (
  previousGeneratedVM: V1VirtualMachine,
  customizedVM: V1VirtualMachine,
  nextGeneratedVM: V1VirtualMachine,
  { isNameChange = false }: ReconcileGeneratedVMOptions = {},
): V1VirtualMachine => {
  const reconciledVM = reconcileVMDraftUpdate(previousGeneratedVM, customizedVM, nextGeneratedVM);
  const storageChanged = !isEqual(
    getGeneratedStorage(previousGeneratedVM),
    getGeneratedStorage(nextGeneratedVM),
  );
  const networkingChanged = !isEqual(
    getGeneratedNetworking(previousGeneratedVM),
    getGeneratedNetworking(nextGeneratedVM),
  );

  return produce(reconciledVM, (draft) => {
    if (storageChanged) {
      ensurePath(draft, 'spec.template.spec.domain.devices');

      if (isNameChange) {
        draft.spec.dataVolumeTemplates = reconcileVMCollection(
          previousGeneratedVM,
          customizedVM,
          nextGeneratedVM,
          getDataVolumeTemplates,
          getName,
        );
        draft.spec.template.spec.domain.devices.disks = reconcileVMCollection(
          previousGeneratedVM,
          customizedVM,
          nextGeneratedVM,
          getDisks,
          getResourceName,
        );
        draft.spec.template.spec.volumes = reconcileGeneratedVolumes(
          previousGeneratedVM,
          customizedVM,
          nextGeneratedVM,
        );
      } else {
        // Changes to generated storage replace the entire group, including user additions.
        draft.spec.dataVolumeTemplates = nextGeneratedVM.spec.dataVolumeTemplates;
        draft.spec.template.spec.domain.devices.disks = getDisks(nextGeneratedVM);
        draft.spec.template.spec.volumes = getVolumes(nextGeneratedVM);
      }
    }

    if (networkingChanged) {
      ensurePath(draft, 'spec.template.spec.domain.devices');

      draft.spec.template.spec.domain.devices.interfaces = getInterfaces(nextGeneratedVM);
      draft.spec.template.spec.networks = getNetworks(nextGeneratedVM);
    }
  });
};
