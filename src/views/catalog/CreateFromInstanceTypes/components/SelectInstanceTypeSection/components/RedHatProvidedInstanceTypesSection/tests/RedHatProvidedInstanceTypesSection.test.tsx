import React from 'react';
import { useNavigate } from 'react-router-dom-v5-compat';

import { RedHatInstanceTypeMetadata } from '@kubevirt-utils/components/AddBootableVolumeModal/components/VolumeMetadata/components/InstanceTypeDrilldownSelect/utils/types';
import useCanPatchFeaturesConfigMap from '@kubevirt-utils/hooks/useCanPatchFeaturesConfigMap';
import useDisabledInstanceTypeFamilies from '@kubevirt-utils/hooks/useInstanceTypeFamilyAvailability/useDisabledInstanceTypeFamilies';
import { operatorNamespaceSignal } from '@kubevirt-utils/store/operatorNamespace';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import useIsACMPage from '@multicluster/useIsACMPage';
import { useFleetAccessReview } from '@stolostron/multicluster-sdk';
import { fireEvent, render, screen } from '@testing-library/react';

import RedHatProvidedInstanceTypesSection from '../RedHatProvidedInstanceTypesSection';

jest.mock('@kubevirt-utils/hooks/useKubevirtTranslation', () => {
  const t = (key: string) => key;
  return { __esModule: true, t, useKubevirtTranslation: () => ({ t }) };
});
jest.mock('react-router-dom-v5-compat', () => ({ useNavigate: jest.fn() }));
jest.mock('@multicluster/hooks/useClusterParam', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('@multicluster/useIsACMPage', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('@kubevirt-utils/hooks/useCanPatchFeaturesConfigMap', () => ({
  __esModule: true,
  default: jest.fn(() => [true, false]),
}));
jest.mock(
  '@kubevirt-utils/hooks/useInstanceTypeFamilyAvailability/useDisabledInstanceTypeFamilies',
  () => ({
    __esModule: true,
    default: jest.fn(),
  }),
);
jest.mock('@stolostron/multicluster-sdk', () => ({ useFleetAccessReview: jest.fn() }));
jest.mock('@openshift-console/dynamic-plugin-sdk', () => ({
  getGroupVersionKindForModel: jest.fn(() => ({ kind: 'ConfigMap', version: 'v1' })),
  useActiveNamespace: jest.fn(() => ['default']),
}));
jest.mock('@catalog/CreateFromInstanceTypes/state/useInstanceTypeVMStore', () => ({
  useInstanceTypeVMStore: jest.fn((selector) =>
    selector({ instanceTypeVMState: { selectedInstanceType: undefined } }),
  ),
}));
jest.mock(
  '@catalog/CreateFromInstanceTypes/components/SelectInstanceTypeSection/hooks/useInstanceTypeCardMenuSection',
  () => ({ __esModule: true, default: jest.fn(() => ({})) }),
);
jest.mock(
  '@catalog/CreateFromInstanceTypes/components/SelectInstanceTypeSection/components/RedHatProvidedInstanceTypesSection/components/RedHatSeriesMenuCard/RedHatSeriesMenuCard',
  () => ({
    __esModule: true,
    default: ({ rhSeriesItem }: { rhSeriesItem: { seriesName: string } }) => (
      <div data-test-id={`series-${rhSeriesItem.seriesName}`}>{rhSeriesItem.seriesName}</div>
    ),
  }),
);

const mockUseCanPatchFeaturesConfigMap = jest.mocked(useCanPatchFeaturesConfigMap);
const mockUseDisabledInstanceTypeFamilies = jest.mocked(useDisabledInstanceTypeFamilies);
const mockUseFleetAccessReview = useFleetAccessReview as jest.Mock;
const mockNavigate = jest.fn();

const redHatMenuItems = {
  items: ['u1', 'm1', 'cx1'].map((seriesName) => ({
    classDisplayNameAnnotation: seriesName.toUpperCase(),
    classLabel: seriesName,
    seriesName,
    sizes: [],
  })),
} as unknown as RedHatInstanceTypeMetadata;

const setFamiliesLoaded = ({
  canEdit = true,
  canEditLoaded = true,
  disabled = ['m1'] as string[],
  loaded = true,
}: {
  canEdit?: boolean;
  canEditLoaded?: boolean;
  disabled?: string[];
  loaded?: boolean;
} = {}) => {
  const disabledSet = new Set(disabled);
  mockUseDisabledInstanceTypeFamilies.mockReturnValue({
    canEdit,
    canEditLoaded,
    disabledFamilies: disabledSet,
    isFamilyVisible: (series: string) => !disabledSet.has(series),
    loaded,
    setFamilyAvailable: jest.fn(),
  } as ReturnType<typeof useDisabledInstanceTypeFamilies>);
};

describe('RedHatProvidedInstanceTypesSection', () => {
  beforeEach(() => {
    operatorNamespaceSignal.value = 'openshift-cnv';
    (useNavigate as jest.Mock).mockReturnValue(mockNavigate);
    (useIsACMPage as jest.Mock).mockReturnValue(false);
    (useClusterParam as jest.Mock).mockReturnValue(undefined);
    mockUseCanPatchFeaturesConfigMap.mockReturnValue([true, false]);
    mockUseFleetAccessReview.mockReturnValue([true, false]);
    setFamiliesLoaded();
  });

  it('renders only the families that are not disabled', () => {
    render(<RedHatProvidedInstanceTypesSection redHatMenuItems={redHatMenuItems} />);

    expect(screen.getByTestId('series-u1')).toBeInTheDocument();
    expect(screen.getByTestId('series-cx1')).toBeInTheDocument();
    expect(screen.queryByTestId('series-m1')).not.toBeInTheDocument();
    expect(screen.queryByText('No compute resources available')).not.toBeInTheDocument();
  });

  it('renders nothing while the features ConfigMap is loading', () => {
    setFamiliesLoaded({ loaded: false });

    const { container } = render(
      <RedHatProvidedInstanceTypesSection redHatMenuItems={redHatMenuItems} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('fails open when the ConfigMap watch errors: every family is shown', () => {
    setFamiliesLoaded({ disabled: [], loaded: true });

    render(<RedHatProvidedInstanceTypesSection redHatMenuItems={redHatMenuItems} />);

    expect(screen.getByTestId('series-u1')).toBeInTheDocument();
    expect(screen.getByTestId('series-m1')).toBeInTheDocument();
    expect(screen.getByTestId('series-cx1')).toBeInTheDocument();
    expect(screen.queryByText('No compute resources available')).not.toBeInTheDocument();
  });

  describe('all families disabled', () => {
    beforeEach(() => setFamiliesLoaded({ disabled: ['u1', 'm1', 'cx1'] }));

    it('shows the empty state and no series cards', () => {
      render(<RedHatProvidedInstanceTypesSection redHatMenuItems={redHatMenuItems} />);

      expect(screen.getByText('No compute resources available')).toBeInTheDocument();
      expect(screen.queryByTestId('series-u1')).not.toBeInTheDocument();
    });

    it('shows the manage-families CTA that navigates to the family availability section', () => {
      render(<RedHatProvidedInstanceTypesSection redHatMenuItems={redHatMenuItems} />);

      fireEvent.click(screen.getByRole('button', { name: 'Manage family availability' }));

      expect(mockNavigate).toHaveBeenCalledWith(
        '/k8s/cluster/instancetype.kubevirt.io~v1beta1~VirtualMachineClusterInstancetype#family-availability-section',
      );
    });

    it('targets the ACM cluster instance types URL when on an ACM page', () => {
      (useIsACMPage as jest.Mock).mockReturnValue(true);
      (useClusterParam as jest.Mock).mockReturnValue('spoke-a');

      render(<RedHatProvidedInstanceTypesSection redHatMenuItems={redHatMenuItems} />);

      fireEvent.click(screen.getByRole('button', { name: 'Manage family availability' }));

      expect(mockNavigate).toHaveBeenCalledWith(
        '/k8s/cluster/spoke-a/instancetype.kubevirt.io~v1beta1~VirtualMachineClusterInstancetype#family-availability-section',
      );
    });

    it('hides the manage-families CTA while the access review is still loading', () => {
      setFamiliesLoaded({ canEditLoaded: false, disabled: ['u1', 'm1', 'cx1'] });

      render(<RedHatProvidedInstanceTypesSection redHatMenuItems={redHatMenuItems} />);

      expect(screen.getByText('No compute resources available')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Manage family availability' }),
      ).not.toBeInTheDocument();
    });

    it('hides the manage-families CTA and points to the administrator without patch access', () => {
      setFamiliesLoaded({ canEdit: false, disabled: ['u1', 'm1', 'cx1'] });

      render(<RedHatProvidedInstanceTypesSection redHatMenuItems={redHatMenuItems} />);

      expect(screen.getByText('No compute resources available')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Manage family availability' }),
      ).not.toBeInTheDocument();
      expect(screen.getByText(/Contact your cluster administrator/)).toBeInTheDocument();
    });
  });

  it('shows the generic empty state without a CTA when no Red Hat provided items exist', () => {
    render(<RedHatProvidedInstanceTypesSection redHatMenuItems={{ items: [] } as never} />);

    expect(
      screen.getByText('No Red Hat provided compute resources are available.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Manage family availability' }),
    ).not.toBeInTheDocument();
  });
});
