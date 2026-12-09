import React from 'react';

import { V1beta1VirtualMachineClusterInstancetype } from '@kubevirt-ui/kubevirt-api/kubevirt';
import useCanPatchFeaturesConfigMap from '@kubevirt-utils/hooks/useCanPatchFeaturesConfigMap';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import { operatorNamespaceSignal } from '@kubevirt-utils/store/operatorNamespace';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import { useFleetAccessReview } from '@stolostron/multicluster-sdk';
import { render, screen } from '@testing-library/react';

import FamilyStatusCell from '../FamilyStatusCell';

jest.mock('@kubevirt-utils/hooks/useKubevirtTranslation', () => {
  const t = (key: string) => key;
  return { t, useKubevirtTranslation: () => ({ t }) };
});

jest.mock('@multicluster/hooks/useK8sWatchData', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('@multicluster/hooks/useClusterParam', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('@kubevirt-utils/hooks/useCanPatchFeaturesConfigMap', () => ({
  __esModule: true,
  default: jest.fn(() => [true, false]),
}));
jest.mock('@stolostron/multicluster-sdk', () => ({ useFleetAccessReview: jest.fn() }));
jest.mock('@openshift-console/dynamic-plugin-sdk', () => ({
  getGroupVersionKindForModel: jest.fn(() => ({ kind: 'ConfigMap', version: 'v1' })),
}));

const mockUseK8sWatchData = useK8sWatchData as jest.Mock;
const mockUseCanPatchFeaturesConfigMap = useCanPatchFeaturesConfigMap as jest.Mock;
const mockUseFleetAccessReview = useFleetAccessReview as jest.Mock;

const makeRow = (name: string, cluster?: string, vendor = 'redhat.com') =>
  ({
    cluster,
    metadata: { labels: { 'instancetype.kubevirt.io/vendor': vendor }, name },
  } as unknown as V1beta1VirtualMachineClusterInstancetype);

const DISABLED: Record<string, string> = {
  'local-cluster': '[]',
  'spoke-a': '["m1"]',
};

describe('FamilyStatusCell', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    operatorNamespaceSignal.value = 'openshift-cnv';
    mockUseCanPatchFeaturesConfigMap.mockReturnValue([true, false]);
    mockUseFleetAccessReview.mockReturnValue([true, false]);
    mockUseK8sWatchData.mockImplementation((resource) => {
      const cluster = (resource as { cluster?: string } | null)?.cluster ?? '';
      return [
        { data: { disabledInstanceTypeFamilies: DISABLED[cluster] ?? '[]' } },
        true,
        undefined,
      ];
    });
  });

  it('shows a skeleton while family availability is loading', () => {
    mockUseK8sWatchData.mockReturnValue([undefined, false, undefined]);
    const { container } = render(<FamilyStatusCell row={makeRow('u1.medium', 'spoke-a')} />);

    expect(container.querySelector('.pf-v6-c-skeleton')).toBeInTheDocument();
    expect(screen.queryByText('Shown in selectors')).not.toBeInTheDocument();
    expect(screen.queryByText('Hidden from selectors')).not.toBeInTheDocument();
  });

  it('fails open when the ConfigMap watch errors: no skeleton, family shown in selectors', () => {
    mockUseK8sWatchData.mockReturnValue([undefined, false, new Error('forbidden')]);
    const { container } = render(<FamilyStatusCell row={makeRow('u1.medium', 'spoke-a')} />);

    expect(container.querySelector('.pf-v6-c-skeleton')).not.toBeInTheDocument();
    expect(screen.getByText('Shown in selectors')).toBeInTheDocument();
  });

  it('shows "Shown in selectors" for an enabled Red Hat family', () => {
    render(<FamilyStatusCell row={makeRow('u1.medium', 'spoke-a')} />);

    expect(screen.getByText('Shown in selectors')).toBeInTheDocument();
  });

  it('shows "Hidden from selectors" for a disabled Red Hat family', () => {
    render(<FamilyStatusCell row={makeRow('m1.large', 'spoke-a')} />);

    expect(screen.getByText('Hidden from selectors')).toBeInTheDocument();
  });

  it('shows a dash for non Red Hat instance types', () => {
    render(<FamilyStatusCell row={makeRow('custom.medium', 'spoke-a', 'example.com')} />);

    expect(screen.queryByText('Shown in selectors')).not.toBeInTheDocument();
    expect(screen.queryByText('Hidden from selectors')).not.toBeInTheDocument();
    expect(screen.getByText(NO_DATA_DASH)).toBeInTheDocument();
  });

  it("reflects each row's own cluster ConfigMap", () => {
    render(
      <>
        <div data-testid="hub">
          <FamilyStatusCell row={makeRow('m1.large', 'local-cluster')} />
        </div>
        <div data-testid="spoke">
          <FamilyStatusCell row={makeRow('m1.large', 'spoke-a')} />
        </div>
      </>,
    );

    expect(screen.getByTestId('hub')).toHaveTextContent('Shown in selectors');
    expect(screen.getByTestId('spoke')).toHaveTextContent('Hidden from selectors');
    expect(mockUseK8sWatchData).toHaveBeenCalledWith(
      expect.objectContaining({ cluster: 'local-cluster' }),
    );
    expect(mockUseK8sWatchData).toHaveBeenCalledWith(
      expect.objectContaining({ cluster: 'spoke-a' }),
    );
  });

  it("reviews patch access on the ConfigMap of the row's own cluster", () => {
    render(<FamilyStatusCell row={makeRow('m1.large', 'spoke-a')} />);

    expect(mockUseCanPatchFeaturesConfigMap).toHaveBeenCalledWith('spoke-a');
  });

  describe('without permission to patch the features ConfigMap', () => {
    it('shows no family status and does not watch the ConfigMap when the user cannot patch', () => {
      mockUseCanPatchFeaturesConfigMap.mockReturnValue([false, false]);
      mockUseFleetAccessReview.mockReturnValue([false, false]);

      render(<FamilyStatusCell row={makeRow('m1.large', 'spoke-a')} />);

      expect(screen.queryByText('Shown in selectors')).not.toBeInTheDocument();
      expect(screen.queryByText('Hidden from selectors')).not.toBeInTheDocument();
      expect(screen.getByText(NO_DATA_DASH)).toBeInTheDocument();
      expect(mockUseK8sWatchData).not.toHaveBeenCalled();
    });

    it('shows no family status while the access review is loading', () => {
      mockUseCanPatchFeaturesConfigMap.mockReturnValue([true, true]);
      mockUseFleetAccessReview.mockReturnValue([true, true]);

      render(<FamilyStatusCell row={makeRow('m1.large', 'spoke-a')} />);

      expect(screen.queryByText('Shown in selectors')).not.toBeInTheDocument();
      expect(screen.queryByText('Hidden from selectors')).not.toBeInTheDocument();
      expect(screen.queryByText(NO_DATA_DASH)).not.toBeInTheDocument();
      expect(mockUseK8sWatchData).not.toHaveBeenCalled();
    });

    it('gates each row on its own cluster', () => {
      mockUseCanPatchFeaturesConfigMap.mockImplementation((cluster?: string) => [
        cluster !== 'spoke-a',
        false,
      ]);
      mockUseFleetAccessReview.mockImplementation(({ cluster }: { cluster?: string }) => [
        cluster !== 'spoke-a',
        false,
      ]);

      render(
        <>
          <div data-testid="hub">
            <FamilyStatusCell row={makeRow('m1.large', 'local-cluster')} />
          </div>
          <div data-testid="spoke">
            <FamilyStatusCell row={makeRow('m1.large', 'spoke-a')} />
          </div>
        </>,
      );

      expect(screen.getByTestId('hub')).toHaveTextContent('Shown in selectors');
      expect(screen.getByTestId('spoke')).not.toHaveTextContent('selectors');
    });
  });
});
