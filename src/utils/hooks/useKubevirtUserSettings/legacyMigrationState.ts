import { useEffect, useState } from 'react';

/**
 * Settled state of the one-shot legacy `kubevirt-user-settings` migration.
 *
 * It lives in its own tiny module (no k8s / SDK imports) so that `operatorNamespace` (loaded early
 * by Module Federation, CNV-102854) and `useKubevirtUserSettings` can share it without pulling the
 * migration implementation into the early init path.
 */

/** Upper bound of the wait for the migration, so standalone / failing setups never stall. */
export const LEGACY_MIGRATION_FALLBACK_TIMEOUT_MS = 5000;

type Listener = () => void;

let settled = false;
const listeners = new Set<Listener>();

export const isLegacyMigrationSettled = (): boolean => settled;

/** Marks the migration as finished (successfully or not, or as never going to run). */
export const markLegacyMigrationSettled = (): void => {
  if (settled) return;

  settled = true;
  for (const listener of Array.from(listeners)) listener();
};

const subscribe = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** @internal Test helper */
export const resetLegacyMigrationState = (): void => {
  settled = false;
  listeners.clear();
};

/**
 * True once the legacy migration settled, or once `timeoutMs` elapsed (fallback). The timer and the
 * subscription are disposed on settle and on unmount.
 */
export const useLegacyMigrationSettled = (
  timeoutMs: number = LEGACY_MIGRATION_FALLBACK_TIMEOUT_MS,
): boolean => {
  const [done, setDone] = useState<boolean>(isLegacyMigrationSettled);

  useEffect(() => {
    if (isLegacyMigrationSettled()) {
      setDone(true);
      return undefined;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    let unsubscribe: (() => void) | undefined;

    const dispose = (): void => {
      if (timer !== undefined) clearTimeout(timer);
      unsubscribe?.();
      timer = undefined;
      unsubscribe = undefined;
    };
    const finish = (): void => {
      dispose();
      setDone(true);
    };

    unsubscribe = subscribe(finish);
    timer = setTimeout(finish, timeoutMs);

    return dispose;
  }, [timeoutMs]);

  return done || isLegacyMigrationSettled();
};
