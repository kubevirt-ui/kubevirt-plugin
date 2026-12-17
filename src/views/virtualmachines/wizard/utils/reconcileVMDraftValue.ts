// @ai-rules:
// 1. [Pattern]: Three-way merge of (original, current, updated) values. `original` is the last
//    generated value, `current` the user-customized one, `updated` the newly generated one.
// 2. [Constraint]: The default conflictResolution is 'updated' (the generated value wins when both
//    sides changed the same leaf). Pass 'current' only for keyed per-item reconciliation, where
//    user edits to a generated resource must survive a regeneration.
// 3. [Gotcha]: Arrays are treated as opaque leaves and are never merged item by item here. Use
//    reconcileGeneratedCollection for keyed collections.
import isEqual from 'lodash/isEqual';

export type ReconciliationConflictResolution = 'current' | 'updated';

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const reconcileValue = (
  originalValue: unknown,
  currentValue: unknown,
  updatedValue: unknown,
  conflictResolution: ReconciliationConflictResolution,
): unknown => {
  if (isEqual(currentValue, originalValue)) return updatedValue;
  if (isEqual(updatedValue, originalValue)) return currentValue;

  if (isObjectRecord(currentValue) && (isObjectRecord(updatedValue) || updatedValue == null)) {
    const originalRecord = isObjectRecord(originalValue) ? originalValue : {};
    const updatedRecord = isObjectRecord(updatedValue) ? updatedValue : {};
    const reconciledRecord: Record<string, unknown> = {};
    const propertyNames = new Set([
      ...Object.keys(originalRecord),
      ...Object.keys(currentValue),
      ...Object.keys(updatedRecord),
    ]);

    propertyNames.forEach((propertyName) => {
      const value = reconcileValue(
        originalRecord[propertyName],
        currentValue[propertyName],
        updatedRecord[propertyName],
        conflictResolution,
      );
      if (value !== undefined) reconciledRecord[propertyName] = value;
    });

    return reconciledRecord;
  }

  // Both the customized draft and the newly generated value changed this value.
  return conflictResolution === 'current' ? currentValue : updatedValue;
};

export const reconcileVMDraftValue = <T>(
  originalValue: T,
  currentValue: T,
  updatedValue: T,
  conflictResolution: ReconciliationConflictResolution = 'updated',
): T => reconcileValue(originalValue, currentValue, updatedValue, conflictResolution) as T;
