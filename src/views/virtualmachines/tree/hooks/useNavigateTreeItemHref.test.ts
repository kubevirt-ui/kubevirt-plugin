import { act, renderHook } from '@testing-library/react';

import useNavigateTreeItemHref from './useNavigateTreeItemHref';

const mockNavigate = jest.fn();
let mockLocation = {
  pathname: '/k8s/all-namespaces/kubevirt.io~v1~VirtualMachine',
  search: '?sortBy=name&direction=asc',
};

jest.mock('react-router', () => ({
  ...jest.requireActual('@remix-run/router'),
  useLocation: () => mockLocation,
  useNavigate: () => mockNavigate,
}));

const flushMicrotasks = (): Promise<void> =>
  new Promise((resolve) => {
    queueMicrotask(resolve);
  });

describe('useNavigateTreeItemHref', () => {
  beforeEach(() => {
    mockLocation = {
      pathname: '/k8s/all-namespaces/kubevirt.io~v1~VirtualMachine',
      search: '?sortBy=name&direction=asc',
    };
    jest.clearAllMocks();
  });

  it('should apply the query after the pathname navigation commits', async () => {
    const { rerender, result } = renderHook(() => useNavigateTreeItemHref());
    const pathname = '/k8s/ns/default/kubevirt.io~v1~VirtualMachine';
    const search = '?project=default&group=group-alpha&sortBy=name&direction=asc';

    act(() => result.current(`${pathname}${search}`));

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenLastCalledWith(pathname);

    mockLocation = { pathname, search: '' };
    rerender();
    await flushMicrotasks();

    expect(mockNavigate).toHaveBeenCalledTimes(2);
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname, search }, { replace: true });
  });

  it('should replace the query immediately when the pathname is unchanged', () => {
    const { result } = renderHook(() => useNavigateTreeItemHref());
    const search = '?project=default';

    act(() => result.current(`${mockLocation.pathname}${search}`));

    expect(mockNavigate).toHaveBeenCalledWith(
      { pathname: mockLocation.pathname, search },
      { replace: true },
    );
  });

  it('should not navigate when the target is already current', () => {
    const { result } = renderHook(() => useNavigateTreeItemHref());

    act(() => result.current(`${mockLocation.pathname}${mockLocation.search}`));

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('should not schedule a second navigation when the target has no query', async () => {
    const { rerender, result } = renderHook(() => useNavigateTreeItemHref());
    const pathname = '/k8s/ns/default/kubevirt.io~v1~VirtualMachine';

    act(() => result.current(pathname));

    mockLocation = { pathname, search: '' };
    rerender();
    await flushMicrotasks();

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith(pathname);
  });
});
