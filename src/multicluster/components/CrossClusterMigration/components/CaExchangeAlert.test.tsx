import { render, screen } from '@testing-library/react';

import CaExchangeAlert from './CaExchangeAlert';

jest.mock('@kubevirt-utils/hooks/useKubevirtTranslation', () => ({
  useKubevirtTranslation: (): { t: (key: string) => string } => ({
    t: (key: string): string => key,
  }),
}));

const baseProps = {
  advisorBaseURL: '/advisor',
  isAdvisorRouteLoaded: true,
  isSourceProxyCclmEnabled: true,
  isTargetProxyCclmEnabled: true,
  selectedClusterTarget: 'target-cluster',
  sourceCluster: 'source-cluster',
};

describe('CaExchangeAlert', () => {
  it('describes a partial exchange as incomplete', () => {
    render(
      <CaExchangeAlert
        {...baseProps}
        caExchange={{
          error: null,
          exchange: jest.fn(),
          isExchanging: false,
          isReady: false,
          response: null,
          state: 'warning',
        }}
      />,
    );

    expect(screen.getByText('Peer CA trust exchange incomplete')).toBeInTheDocument();
  });
});
