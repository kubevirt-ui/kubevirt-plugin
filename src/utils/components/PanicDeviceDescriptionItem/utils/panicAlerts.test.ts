import type { TFunction } from 'i18next';

import {
  CLUSTER_VM_PANIC_DETECTED_ALERT,
  getPanicAlertDisplayName,
  isPanicAlertName,
  VM_NON_RECOVERABLE_OS_PANIC_ALERT,
} from './panicAlerts';

const t = ((key: string) => key) as TFunction;

describe('panicAlerts', () => {
  it('identifies known panic alert names', () => {
    expect(isPanicAlertName(VM_NON_RECOVERABLE_OS_PANIC_ALERT)).toBe(true);
    expect(isPanicAlertName(CLUSTER_VM_PANIC_DETECTED_ALERT)).toBe(true);
    expect(isPanicAlertName('OtherAlert')).toBe(false);
    expect(isPanicAlertName(undefined)).toBe(false);
  });

  it('returns a friendly display name for panic alerts', () => {
    expect(getPanicAlertDisplayName(VM_NON_RECOVERABLE_OS_PANIC_ALERT, t)).toBe(
      'Panic detected in guest OS',
    );
    expect(getPanicAlertDisplayName('OtherAlert', t)).toBe('OtherAlert');
    expect(getPanicAlertDisplayName(undefined, t)).toBe('');
  });
});
