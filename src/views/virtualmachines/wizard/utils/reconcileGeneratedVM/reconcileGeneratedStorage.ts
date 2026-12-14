import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import {
  getDataVolumeTemplates,
  getDisks,
  type getVolumes,
} from '@kubevirt-utils/resources/vm/utils/selectors';

import { getResourceName } from './getResourceName';
import { reconcileGeneratedVolumes } from './reconcileGeneratedVolumes';
import { reconcileVMCollection } from './reconcileVMCollection';

export type GeneratedStorage = {
  dataVolumeTemplates: ReturnType<typeof getDataVolumeTemplates>;
  disks: ReturnType<typeof getDisks>;
  volumes: ReturnType<typeof getVolumes>;
};

type GeneratedStorageReconciliation = {
  generated: GeneratedStorage;
  reconciled: GeneratedStorage;
};

export const reconcileGeneratedStorage = (
  previousGeneratedVM: V1VirtualMachine,
  customizedVM: V1VirtualMachine,
  nextGeneratedVM: V1VirtualMachine,
): GeneratedStorageReconciliation => {
  const dataVolumeTemplatesReconciliation = reconcileVMCollection(
    previousGeneratedVM,
    customizedVM,
    nextGeneratedVM,
    getDataVolumeTemplates,
    getName,
    (previousGenerated, nextGenerated) => ({
      ...nextGenerated,
      metadata: {
        ...nextGenerated.metadata,
        name: getName(previousGenerated),
      },
    }),
  );

  const disksReconciliation = reconcileVMCollection(
    previousGeneratedVM,
    customizedVM,
    nextGeneratedVM,
    getDisks,
    getResourceName,
    (previousGenerated, nextGenerated) => ({
      ...nextGenerated,
      name: getResourceName(previousGenerated),
    }),
  );

  const volumesReconciliation = reconcileGeneratedVolumes(
    previousGeneratedVM,
    customizedVM,
    nextGeneratedVM,
  );

  return {
    generated: {
      dataVolumeTemplates: dataVolumeTemplatesReconciliation.generated,
      disks: disksReconciliation.generated,
      volumes: volumesReconciliation.generated,
    },
    reconciled: {
      dataVolumeTemplates: dataVolumeTemplatesReconciliation.reconciled,
      disks: disksReconciliation.reconciled,
      volumes: volumesReconciliation.reconciled,
    },
  };
};
