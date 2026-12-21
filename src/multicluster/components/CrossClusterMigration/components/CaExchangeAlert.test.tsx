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
  it('does not render when no target cluster is selected', () => {
    render(
      <CaExchangeAlert
        {...baseProps}
        caExchange={{
          clearKubevirtCA: false,
          error: null,
          exchange: jest.fn(),
          isExchanging: false,
          isReady: false,
          response: null,
          setClearKubevirtCA: jest.fn(),
          state: 'idle',
        }}
        selectedClusterTarget=""
      />,
    );

    expect(screen.queryByText('Peer CA trust exchange required')).not.toBeInTheDocument();
  });

  it('does not render when the source cluster lacks the proxy-CCLM label', () => {
    render(
      <CaExchangeAlert
        {...baseProps}
        caExchange={{
          clearKubevirtCA: false,
          error: null,
          exchange: jest.fn(),
          isExchanging: false,
          isReady: false,
          response: null,
          setClearKubevirtCA: jest.fn(),
          state: 'idle',
        }}
        isSourceProxyCclmEnabled={false}
      />,
    );

    expect(screen.queryByText('Peer CA trust exchange required')).not.toBeInTheDocument();
  });

  it('does not render when the target cluster lacks the proxy-CCLM label', () => {
    render(
      <CaExchangeAlert
        {...baseProps}
        caExchange={{
          clearKubevirtCA: false,
          error: null,
          exchange: jest.fn(),
          isExchanging: false,
          isReady: false,
          response: null,
          setClearKubevirtCA: jest.fn(),
          state: 'idle',
        }}
        isTargetProxyCclmEnabled={false}
      />,
    );

    expect(screen.queryByText('Peer CA trust exchange required')).not.toBeInTheDocument();
  });

  it('describes a partial exchange as incomplete', () => {
    render(
      <CaExchangeAlert
        {...baseProps}
        caExchange={{
          clearKubevirtCA: false,
          error: null,
          exchange: jest.fn(),
          isExchanging: false,
          isReady: false,
          response: null,
          setClearKubevirtCA: jest.fn(),
          state: 'warning',
        }}
      />,
    );

    expect(screen.getByText('Peer CA trust exchange incomplete')).toBeInTheDocument();
  });
});
