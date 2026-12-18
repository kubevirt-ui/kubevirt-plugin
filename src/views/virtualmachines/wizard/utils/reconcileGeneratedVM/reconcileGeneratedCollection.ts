import { reconcileVMDraftValue } from '@virtualmachines/wizard/utils/reconcileVMDraftValue';

export type ResourceReconciliationKeys = {
  fallback?: string;
  primary?: string;
};

type ResourceKeysGetter<T> = (resource: T) => ResourceReconciliationKeys;

type GeneratedKeyCollisions = {
  fallback: boolean;
  primary: boolean;
};

export type GeneratedKeyCollisionResolver<T> = (
  previousGenerated: T,
  nextGenerated: T,
  collisions: GeneratedKeyCollisions,
) => T;

export type GeneratedCollectionReconciliation<T> = {
  generated: T[] | undefined;
  reconciled: T[] | undefined;
};

const getGeneratedResourceIndexes = <T>(
  previousGenerated: T[],
  customized: T[],
  getResourceKeys: ResourceKeysGetter<T>,
): number[] => {
  const generatedIndexes = customized.map(() => -1);

  for (const keyType of ['primary', 'fallback'] as const) {
    for (const [generatedIndex, previousGeneratedResource] of previousGenerated.entries()) {
      if (generatedIndexes.includes(generatedIndex)) continue;

      const generatedKey = getResourceKeys(previousGeneratedResource)[keyType];
      if (!generatedKey) continue;

      const customizedIndex = customized.findIndex(
        (customizedResource, index) =>
          generatedIndexes[index] < 0 &&
          getResourceKeys(customizedResource)[keyType] === generatedKey,
      );

      if (customizedIndex >= 0) generatedIndexes[customizedIndex] = generatedIndex;
    }
  }

  return generatedIndexes;
};

export const reconcileGeneratedCollection = <T>(
  previousGenerated: T[] | undefined,
  customized: T[] | undefined,
  nextGenerated: T[] | undefined,
  getResourceKeys: ResourceKeysGetter<T>,
  resolveGeneratedKeyCollision: GeneratedKeyCollisionResolver<T>,
): GeneratedCollectionReconciliation<T> => {
  if (!previousGenerated || !customized || !nextGenerated) {
    return { generated: nextGenerated, reconciled: customized };
  }
  if (previousGenerated.length !== nextGenerated.length) {
    return { generated: nextGenerated, reconciled: customized };
  }

  const generatedIndexes = getGeneratedResourceIndexes(
    previousGenerated,
    customized,
    getResourceKeys,
  );

  const collisionSafeNextGenerated = nextGenerated.map((nextGeneratedResource, generatedIndex) => {
    const customizedIndex = generatedIndexes.indexOf(generatedIndex);
    const nextGeneratedKeys = getResourceKeys(nextGeneratedResource);
    const otherCustomizedResources = customized.filter(
      (_resource, index) => index !== customizedIndex,
    );

    const collisions = {
      fallback: Boolean(
        nextGeneratedKeys.fallback &&
        otherCustomizedResources.some(
          (resource) => getResourceKeys(resource).fallback === nextGeneratedKeys.fallback,
        ),
      ),
      primary: Boolean(
        nextGeneratedKeys.primary &&
        otherCustomizedResources.some(
          (resource) => getResourceKeys(resource).primary === nextGeneratedKeys.primary,
        ),
      ),
    };

    return collisions.primary || collisions.fallback
      ? resolveGeneratedKeyCollision(
          previousGenerated[generatedIndex],
          nextGeneratedResource,
          collisions,
        )
      : nextGeneratedResource;
  });

  const reconciled = customized.map((customizedResource, customizedIndex) => {
    const generatedIndex = generatedIndexes[customizedIndex];

    if (generatedIndex < 0) return customizedResource;

    return reconcileVMDraftValue(
      previousGenerated[generatedIndex],
      customizedResource,
      collisionSafeNextGenerated[generatedIndex],
      'current',
    );
  });

  return { generated: collisionSafeNextGenerated, reconciled };
};
