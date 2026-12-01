import { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Alert, AlertVariant, Button, ButtonVariant } from '@patternfly/react-core';

import type useCaExchange from '../hooks/useCaExchange';
import { type CclmCaExchangeState } from '../hooks/useCaExchange';
import CaTrustStatusCards from './CaTrustStatusCards';

const CA_ALERT_VARIANTS: Record<CclmCaExchangeState, AlertVariant> = {
  failure: AlertVariant.danger,
  idle: AlertVariant.info,
  loading: AlertVariant.info,
  success: AlertVariant.success,
  warning: AlertVariant.warning,
};

type CaExchangeAlertProps = {
  advisorBaseURL: null | string;
  caExchange: ReturnType<typeof useCaExchange>;
  isAdvisorRouteLoaded: boolean;
  isSourceProxyCclmEnabled: boolean;
  isTargetProxyCclmEnabled: boolean;
  selectedClusterTarget: string;
  sourceCluster: string;
};

const CaExchangeAlert: FC<CaExchangeAlertProps> = ({
  advisorBaseURL,
  caExchange,
  isAdvisorRouteLoaded,
  isSourceProxyCclmEnabled,
  isTargetProxyCclmEnabled,
  selectedClusterTarget,
  sourceCluster,
}) => {
  const { t } = useKubevirtTranslation();

  const getAlertTitle = (): string => {
    switch (caExchange.state) {
      case 'failure':
        return t('Peer CA trust exchange failed');
      case 'success':
        return t('Peer CA trust configured');
      case 'warning':
        return caExchange.isReady
          ? t('Peer CA trust configured with warnings')
          : t('Peer CA trust exchange incomplete');
      default:
        return t('Peer CA trust exchange required');
    }
  };

  const getMessage = (): string => {
    if (!advisorBaseURL && isAdvisorRouteLoaded) {
      return t('The migration advisor route is not available. Install it to exchange trusted CAs.');
    }
    if (!isSourceProxyCclmEnabled) {
      return t(
        'The source cluster must be labeled acm/proxy-cclm=true before trusted CA exchange.',
      );
    }
    if (!selectedClusterTarget) {
      return t('Select a target cluster to exchange trusted CAs.');
    }
    if (!isTargetProxyCclmEnabled) {
      return t('The target cluster must be labeled acm/proxy-cclm=true.');
    }
    return t(
      'Exchange the kubevirt-ca trust between {{sourceCluster}} and {{targetCluster}} before migration.',
      {
        sourceCluster,
        targetCluster: selectedClusterTarget,
      },
    );
  };

  const getButtonText = (): string => {
    if (caExchange.isExchanging) return t('Exchanging trusted CA');
    if (caExchange.state === 'success' || caExchange.state === 'warning') {
      return t('Exchange trusted CA again');
    }
    return t('Exchange trusted CA');
  };

  const variant =
    !isSourceProxyCclmEnabled || !selectedClusterTarget
      ? AlertVariant.info
      : CA_ALERT_VARIANTS[caExchange.state];

  return (
    <Alert isInline title={getAlertTitle()} variant={variant}>
      <p>{getMessage()}</p>
      {(caExchange.response?.clusterA ?? caExchange.response?.clusterB) && (
        <CaTrustStatusCards
          clusterA={caExchange.response?.clusterA}
          clusterB={caExchange.response?.clusterB}
        />
      )}
      {caExchange.response?.message && (
        <div className="crossclustermigration-target-step__ca-note">
          {caExchange.response.message}
        </div>
      )}
      {caExchange.response?.warnings?.map((warning) => (
        <p key={`${warning.cluster}-${warning.code}`}>{warning.message}</p>
      ))}
      {caExchange.error?.message && <p>{caExchange.error.message}</p>}

      {advisorBaseURL && isSourceProxyCclmEnabled && isTargetProxyCclmEnabled && (
        <Button
          className="pf-v6-u-mt-sm"
          isDisabled={caExchange.isExchanging}
          isLoading={caExchange.isExchanging}
          onClick={caExchange.exchange}
          variant={ButtonVariant.secondary}
        >
          {getButtonText()}
        </Button>
      )}
    </Alert>
  );
};

export default CaExchangeAlert;
