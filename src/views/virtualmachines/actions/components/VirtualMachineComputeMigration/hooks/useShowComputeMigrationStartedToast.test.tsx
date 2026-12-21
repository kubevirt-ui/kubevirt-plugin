import { type ReactElement } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type HelperOptions } from '@kubevirt-utils/hooks/useKubevirtToast/types';
import { fireEvent, render, renderHook, screen } from '@testing-library/react';

import useShowComputeMigrationStartedToast from './useShowComputeMigrationStartedToast';

const MIGRATIONS_PATH = '/k8s/ns/default/virtualization-migrations';

const vm = {
  metadata: { name: 'test-vm', namespace: 'default' },
} as V1VirtualMachine;

const navigate = jest.fn();
const removeToast = jest.fn();
let toastContent: ReactElement | undefined;

const addInfoToast = jest.fn((options: HelperOptions) => {
  toastContent = options.content as ReactElement | undefined;
  return 'toast-1';
});

jest.mock('@kubevirt-utils/hooks/useKubevirtToast', () => ({
  __esModule: true,
  default: () => ({ addInfoToast, removeToast }),
}));

jest.mock('@kubevirt-utils/hooks/useActiveNamespace', () => ({
  __esModule: true,
  default: () => 'default',
}));

jest.mock('@multicluster/hooks/useActiveClusterParam', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('react-router', () => ({
  ...jest.requireActual('react-router'),
  useNavigate: () => navigate,
}));

describe('useShowComputeMigrationStartedToast', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    toastContent = undefined;
  });

  it('should open the compute migrations page when the link is pressed', () => {
    const { result } = renderHook(() => useShowComputeMigrationStartedToast());

    result.current(vm);

    render(toastContent);

    expect(addInfoToast).toHaveBeenCalledWith(
      expect.objectContaining({
        persistInDrawer: false,
        title: 'Migration has started',
      }),
    );
    expect(addInfoToast.mock.calls[0][0].timeout).toBeUndefined();

    fireEvent.click(screen.getByRole('button', { name: 'Compute migrations' }));

    expect(navigate).toHaveBeenCalledWith(MIGRATIONS_PATH);
    expect(removeToast).toHaveBeenCalledWith('toast-1');
  });
});
