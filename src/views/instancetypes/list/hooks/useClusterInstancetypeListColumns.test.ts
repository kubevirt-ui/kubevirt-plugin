import useCanPatchFeaturesConfigMap from '@kubevirt-utils/hooks/useCanPatchFeaturesConfigMap';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import useIsACMPage from '@multicluster/useIsACMPage';
import { renderHook } from '@testing-library/react-hooks';

import useClusterInstancetypeListColumns from './useClusterInstancetypeListColumns';

jest.mock('@kubevirt-utils/hooks/useCanPatchFeaturesConfigMap', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('@kubevirt-utils/hooks/useKubevirtTranslation', () => {
  const t = (key: string) => key;
  return { __esModule: true, t, useKubevirtTranslation: () => ({ t }) };
});
jest.mock(
  '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettingsTableColumns',
  () => ({
    __esModule: true,
    default: jest.fn(({ columns }) => [columns, jest.fn(), true, undefined]),
  }),
);
jest.mock('@multicluster/hooks/useClusterParam', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('@multicluster/useIsACMPage', () => ({ __esModule: true, default: jest.fn() }));

const mockCanPatch = useCanPatchFeaturesConfigMap as jest.Mock;

const columnIds = (): string[] => {
  const { result } = renderHook(() =>
    useClusterInstancetypeListColumns({ endIndex: 10, page: 1, perPage: 10, startIndex: 0 }, []),
  );
  return result.current[0].map(({ id }) => id);
};

describe('useClusterInstancetypeListColumns', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useIsACMPage as jest.Mock).mockReturnValue(false);
    (useClusterParam as jest.Mock).mockReturnValue(null);
    mockCanPatch.mockReturnValue([true, false]);
  });

  it('includes the family status column when the user can patch the features ConfigMap', () => {
    expect(columnIds()).toEqual(['name', 'cpu', 'memory', 'vendor', 'familyStatus', '']);
  });

  it('omits the family status column when the user cannot patch the features ConfigMap', () => {
    mockCanPatch.mockReturnValue([false, false]);

    expect(columnIds()).toEqual(['name', 'cpu', 'memory', 'vendor', '']);
  });

  it('omits the family status column while the access review is loading', () => {
    mockCanPatch.mockReturnValue([true, true]);

    expect(columnIds()).toEqual(['name', 'cpu', 'memory', 'vendor', '']);
  });

  it('still adds the cluster column on the ACM all-clusters page independently of family status', () => {
    (useIsACMPage as jest.Mock).mockReturnValue(true);
    mockCanPatch.mockReturnValue([false, false]);

    expect(columnIds()).toEqual(['name', 'cluster', 'cpu', 'memory', 'vendor', '']);
  });
});
