import isEqual from 'lodash/isEqual';

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

type ReconciliationConflictResolution = 'current' | 'updated';

export function reconcileVMDraftValue<T>(
  originalValue: T,
  currentValue: T,
  updatedValue: T,
  conflictResolution?: ReconciliationConflictResolution,
): T;

export function reconcileVMDraftValue(
  originalValue: unknown,
  currentValue: unknown,
  updatedValue: unknown,
  conflictResolution: ReconciliationConflictResolution = 'updated',
): unknown {
  if (isEqual(currentValue, originalValue)) return updatedValue;
  if (isEqual(updatedValue, originalValue)) return currentValue;

  const canReconcileObjectProperties =
    isObjectRecord(currentValue) && (isObjectRecord(updatedValue) || updatedValue == null);

  if (canReconcileObjectProperties) {
    const originalRecord = isObjectRecord(originalValue) ? originalValue : {};
    const updatedRecord = isObjectRecord(updatedValue) ? updatedValue : {};
    const reconciledRecord: Record<string, unknown> = {};

    const propertyNames = new Set([
      ...Object.keys(originalRecord),
      ...Object.keys(currentValue),
      ...Object.keys(updatedRecord),
    ]);

    propertyNames.forEach((propertyName) => {
      const value = reconcileVMDraftValue(
        originalRecord[propertyName],
        currentValue[propertyName],
        updatedRecord[propertyName],
        conflictResolution,
      );

      if (value !== undefined) reconciledRecord[propertyName] = value;
    });

    return reconciledRecord;
  }

  return conflictResolution === 'current' ? currentValue : updatedValue;
}
