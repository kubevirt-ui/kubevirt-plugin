import { render, screen } from '@testing-library/react';

import TargetInput from './TargetInput';

jest.mock('@kubevirt-utils/hooks/useKubevirtTranslation', () => ({
  useKubevirtTranslation: (): { t: (key: string) => string } => ({
    t: (key: string): string => key,
  }),
}));

jest.mock('@kubevirt-utils/components/FilterSelect/InlineFilterSelect', () => ({
  __esModule: true,
  default: () => <div data-testid="cluster-select" />,
}));

describe('TargetInput', () => {
  it('keeps the target cluster selector available when project loading fails', () => {
    const { container } = render(
      <TargetInput
        clustersOptions={[]}
        onClusterChange={jest.fn()}
        onProjectChange={jest.fn()}
        projectOptions={[]}
        projectsError={new Error('Unable to load projects')}
        projectsLoaded={true}
        selectedClusterTarget="target-cluster"
        selectedProjectTarget="target-project"
      />,
    );

    expect(container.querySelector('[data-testid="cluster-select"]')).not.toBeNull();
    expect(screen.getByText('Unable to load target projects')).toBeInTheDocument();
    expect(screen.getByText('Unable to load projects')).toBeInTheDocument();
  });
});
