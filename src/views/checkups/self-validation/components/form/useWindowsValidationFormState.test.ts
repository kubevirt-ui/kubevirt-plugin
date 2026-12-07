import { act, renderHook } from '@testing-library/react';

import { TEST_SUITE_TIER2 } from '../../utils/checkupConfigConstants';
import useWindowsValidationFormState from './useWindowsValidationFormState';

describe('useWindowsValidationFormState', () => {
  it('should reset EULA when switching to a disconnected environment', () => {
    const { result } = renderHook(() => useWindowsValidationFormState([TEST_SUITE_TIER2]));

    act(() => {
      result.current.setWindowsServerTesting(true);
      result.current.setIsEulaConfirmed(true);
    });

    expect(result.current.isEulaConfirmed).toBe(true);

    act(() => {
      result.current.setIsDisconnectedEnvironment(true);
    });

    expect(result.current.isDisconnectedEnvironment).toBe(true);
    expect(result.current.isEulaConfirmed).toBe(false);
  });

  it('should clear disconnected state and EULA when Windows testing is turned off', () => {
    const { result } = renderHook(() => useWindowsValidationFormState([TEST_SUITE_TIER2]));

    act(() => {
      result.current.setWindowsServerTesting(true);
      result.current.setIsDisconnectedEnvironment(true);
      result.current.setWinImageDownloadUrl('https://mirror.local/win.iso');
    });

    act(() => {
      result.current.setWindowsServerTesting(false);
    });

    expect(result.current.windowsServerTesting).toBe(false);
    expect(result.current.isDisconnectedEnvironment).toBe(false);
    expect(result.current.isEulaConfirmed).toBe(false);
    expect(result.current.winImageDownloadUrl).toBe('');
  });

  it('should disable Windows testing when Tier2 is removed', () => {
    const { rerender, result } = renderHook(({ suites }) => useWindowsValidationFormState(suites), {
      initialProps: { suites: [TEST_SUITE_TIER2] },
    });

    act(() => {
      result.current.setWindowsServerTesting(true);
      result.current.setIsDisconnectedEnvironment(true);
    });

    rerender({ suites: ['compute'] });

    expect(result.current.windowsServerTesting).toBe(false);
    expect(result.current.isDisconnectedEnvironment).toBe(false);
  });
});
