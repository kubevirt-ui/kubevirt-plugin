import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';

import {
  type GeneratedCollectionReconciliation,
  type GeneratedKeyCollisionResolver,
  reconcileGeneratedCollection,
} from './reconcileGeneratedCollection';

type VMCollectionGetter<T> = (vm: V1VirtualMachine) => T[] | undefined;

export const reconcileVMCollection = <T>(
  previousGeneratedVM: V1VirtualMachine,
  customizedVM: V1VirtualMachine,
  nextGeneratedVM: V1VirtualMachine,
  getCollection: VMCollectionGetter<T>,
  getResourceKey: (resource: T) => string | undefined,
  resolveGeneratedKeyCollision: GeneratedKeyCollisionResolver<T>,
): GeneratedCollectionReconciliation<T> => {
  const getResourceKeys = (resource: T): { primary?: string } => ({
    primary: getResourceKey(resource),
  });

  return reconcileGeneratedCollection(
    getCollection(previousGeneratedVM),
    getCollection(customizedVM),
    getCollection(nextGeneratedVM),
    getResourceKeys,
    resolveGeneratedKeyCollision,
  );
};
