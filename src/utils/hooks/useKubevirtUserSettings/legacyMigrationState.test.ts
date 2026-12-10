import { act, renderHook } from '@testing-library/react';

import {
  isLegacyMigrationSettled,
  LEGACY_MIGRATION_FALLBACK_TIMEOUT_MS,
  markLegacyMigrationSettled,
  resetLegacyMigrationState,
  useLegacyMigrationSettled,
} from './legacyMigrationState';

beforeEach(() => {
  resetLegacyMigrationState();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('legacyMigrationState', () => {
  it('is not settled until marked', () => {
    expect(isLegacyMigrationSettled()).toBe(false);
    markLegacyMigrationSettled();
    expect(isLegacyMigrationSettled()).toBe(true);
  });

  it('is settled immediately when the migration already settled', () => {
    markLegacyMigrationSettled();
    const { result } = renderHook(() => useLegacyMigrationSettled());

    expect(result.current).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('settles every waiting hook and disposes their timers', () => {
    const { result: firstResult } = renderHook(() => useLegacyMigrationSettled());
    const { result: secondResult } = renderHook(() => useLegacyMigrationSettled());
    expect(firstResult.current).toBe(false);
    expect(jest.getTimerCount()).toBe(2);

    act(() => {
      markLegacyMigrationSettled();
    });

    expect(firstResult.current).toBe(true);
    expect(secondResult.current).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('falls back to settled after the timeout', () => {
    const { result } = renderHook(() => useLegacyMigrationSettled(100));

    act(() => {
      jest.advanceTimersByTime(99);
    });
    expect(result.current).toBe(false);

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('uses a bounded default fallback timeout', () => {
    expect(LEGACY_MIGRATION_FALLBACK_TIMEOUT_MS).toBeGreaterThan(0);
    expect(LEGACY_MIGRATION_FALLBACK_TIMEOUT_MS).toBeLessThanOrEqual(10000);
  });

  it('disposes the timer and the subscription on unmount', () => {
    const { unmount } = renderHook(() => useLegacyMigrationSettled());
    expect(jest.getTimerCount()).toBe(1);

    unmount();
    expect(jest.getTimerCount()).toBe(0);

    // Must not throw or update an unmounted hook
    expect(() => markLegacyMigrationSettled()).not.toThrow();
  });
});
