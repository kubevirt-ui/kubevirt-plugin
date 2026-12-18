import { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Alert, AlertVariant, Button, ButtonVariant, Checkbox, FormGroup } from '@patternfly/react-core';

import type useCaExchange from '../hooks/useCaExchange';
import { type CclmCaExchangeState } from '../hooks/useCaExchange';
import CaTrustStatusCards from './CaTrustStatusCards';
import { getCaExchangeAlertTitle } from './utils';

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

  if (!selectedClusterTarget || !isSourceProxyCclmEnabled || !isTargetProxyCclmEnabled) return null;

  const getMessage = (): string => {
    if (!advisorBaseURL && isAdvisorRouteLoaded) {
      return t('The migration advisor route is not available. Install it to exchange trusted CAs.');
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

  const variant = CA_ALERT_VARIANTS[caExchange.state];

  return (
    <Alert
      isInline
      title={getCaExchangeAlertTitle(t, caExchange.state, caExchange.isReady)}
      variant={variant}
    >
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
        <>
          <FormGroup className="pf-v6-u-mt-sm">
            <Checkbox
              id="cclm-ca-exchange-clear-kubevirt-ca"
              isChecked={caExchange.clearKubevirtCA}
              isDisabled={caExchange.isExchanging}
              label={t('Clear and refresh kubevirt-ca before exchange')}
              onChange={(_event, checked) => caExchange.setClearKubevirtCA(checked)}
            />
            <p className="pf-v6-c-helper-text">
              {t(
                'Destructive: removes peer CAs on each spoke until the CNV operator reconciles. Use when kubevirt-ca bundles are oversized or stale.',
              )}
            </p>
          </FormGroup>
          <Button
            className="pf-v6-u-mt-sm"
            isDisabled={caExchange.isExchanging}
            isLoading={caExchange.isExchanging}
            onClick={caExchange.exchange}
            variant={ButtonVariant.secondary}
          >
            {getButtonText()}
          </Button>
        </>
      )}
    </Alert>
  );
};

export default CaExchangeAlert;
