import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';

import { reconcileGeneratedCollection } from './reconcileGeneratedCollection';

type VMCollectionGetter<T> = (vm: V1VirtualMachine) => T[] | undefined;

export const reconcileVMCollection = <T>(
  previousGeneratedVM: V1VirtualMachine,
  customizedVM: V1VirtualMachine,
  nextGeneratedVM: V1VirtualMachine,
  getCollection: VMCollectionGetter<T>,
  getResourceKey: (resource: T) => string | undefined,
): T[] | undefined =>
  reconcileGeneratedCollection(
    getCollection(previousGeneratedVM),
    getCollection(customizedVM),
    getCollection(nextGeneratedVM),
    getResourceKey,
  );
