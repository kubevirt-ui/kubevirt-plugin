import { act, renderHook } from '@testing-library/react';

import useMigratedSearchParams from './useMigratedSearchParams';

const mockRawSearchParams = new URLSearchParams();
const mockSetSearchParams = jest.fn();

jest.mock('react-router', () => ({
  useSearchParams: () => [mockRawSearchParams, mockSetSearchParams],
}));

describe('useMigratedSearchParams', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/');
    mockRawSearchParams.forEach((_value, key) => mockRawSearchParams.delete(key));
    jest.clearAllMocks();
  });

  it('should update changed search parameters synchronously with replace', () => {
    const { result } = renderHook(() => useMigratedSearchParams());
    const nextParams = new URLSearchParams('project=default');

    act(() => result.current[1](nextParams));

    expect(mockSetSearchParams).toHaveBeenCalledWith(nextParams, { replace: true });
  });

  it('should skip an update when the search parameters are unchanged', () => {
    window.history.replaceState({}, '', '/?project=default');
    const { result } = renderHook(() => useMigratedSearchParams());

    act(() => result.current[1](new URLSearchParams('project=default')));

    expect(mockSetSearchParams).not.toHaveBeenCalled();
  });

  it('should run functional updates against the latest browser search parameters', () => {
    window.history.replaceState({}, '', '/?project=default&sortBy=name');
    const { result } = renderHook(() => useMigratedSearchParams());

    act(() =>
      result.current[1]((currentParams) => {
        currentParams.set('group', 'group-alpha');
        return currentParams;
      }),
    );

    const updatedParams = mockSetSearchParams.mock.calls[0][0] as URLSearchParams;
    expect(updatedParams.toString()).toBe('project=default&sortBy=name&group=group-alpha');
    expect(mockSetSearchParams).toHaveBeenCalledWith(updatedParams, { replace: true });
  });
});
