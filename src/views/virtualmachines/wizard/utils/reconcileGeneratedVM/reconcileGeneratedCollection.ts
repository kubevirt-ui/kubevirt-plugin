// @ai-rules:
// 1. [Constraint]: Only used for name-only regenerations. Items are matched by key between the
//    previous generated collection and the customized one, so renamed generated items keep the
//    user's edits and user-added items (no match) are kept untouched.
// 2. [Pattern]: If generation changed the collection's structure (length differs) the customized
//    collection is returned as is. Callers must only invoke this for name-only changes.
// 3. [Gotcha]: A renamed generated key that collides with another customized item is not applied.
import { reconcileVMDraftValue } from '@virtualmachines/wizard/utils/reconcileVMDraftValue';

type ResourceKeyGetter<T> = (resource: T) => string | undefined;

export const reconcileGeneratedCollection = <T>(
  previousGenerated: T[] | undefined,
  customized: T[] | undefined,
  nextGenerated: T[] | undefined,
  getResourceKey: ResourceKeyGetter<T>,
): T[] | undefined => {
  if (!previousGenerated || !customized || !nextGenerated) return customized;
  if (previousGenerated.length !== nextGenerated.length) return customized;

  return customized.map((customizedResource, customizedIndex) => {
    const customizedKey = getResourceKey(customizedResource);
    if (!customizedKey) return customizedResource;

    const generatedIndex = previousGenerated.findIndex(
      (generatedResource) => getResourceKey(generatedResource) === customizedKey,
    );

    if (generatedIndex < 0) return customizedResource;

    const nextGeneratedKey = getResourceKey(nextGenerated[generatedIndex]);
    const hasGeneratedKeyCollision =
      Boolean(nextGeneratedKey) &&
      nextGeneratedKey !== customizedKey &&
      customized.some(
        (resource, resourceIndex) =>
          resourceIndex !== customizedIndex && getResourceKey(resource) === nextGeneratedKey,
      );

    if (hasGeneratedKeyCollision) return customizedResource;

    return reconcileVMDraftValue(
      previousGenerated[generatedIndex],
      customizedResource,
      nextGenerated[generatedIndex],
      'current',
    );
  });
};
