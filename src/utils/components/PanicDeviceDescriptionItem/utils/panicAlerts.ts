import type { TFunction } from 'i18next';

export const VM_NON_RECOVERABLE_OS_PANIC_ALERT = 'VMNonRecoverableOSPanic';
export const CLUSTER_VM_PANIC_DETECTED_ALERT = 'ClusterVMPanicDetected';

const PANIC_ALERT_NAMES = new Set([
  VM_NON_RECOVERABLE_OS_PANIC_ALERT,
  CLUSTER_VM_PANIC_DETECTED_ALERT,
]);

export const isPanicAlertName = (alertName?: string): boolean =>
  Boolean(alertName && PANIC_ALERT_NAMES.has(alertName));

export const getPanicAlertDisplayName = (alertName: string | undefined, t: TFunction): string =>
  isPanicAlertName(alertName) ? t('Panic detected in guest OS') : (alertName ?? '');
