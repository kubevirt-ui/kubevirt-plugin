import { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { CheckCircleIcon, ExclamationCircleIcon } from '@patternfly/react-icons';

import { type CclmCaExchangeClusterStatus } from '../hooks/useCaExchange';

type CaTrustStatusCardsProps = {
  clusterA?: CclmCaExchangeClusterStatus;
  clusterB?: CclmCaExchangeClusterStatus;
};

const CaTrustStatusCards: FC<CaTrustStatusCardsProps> = ({ clusterA, clusterB }) => {
  const { t } = useKubevirtTranslation();

  return (
    <div className="crossclustermigration-target-step__ca-status-grid">
      {[clusterA, clusterB].filter(Boolean).map((clusterStatus) => (
        <div
          aria-label={t('CA trust status for {{cluster}}', { cluster: clusterStatus.cluster })}
          className="crossclustermigration-target-step__ca-status-card"
          key={clusterStatus.cluster}
          role="group"
        >
          <div className="crossclustermigration-target-step__ca-status-header">
            {clusterStatus.caVerified ? (
              <CheckCircleIcon color="var(--pf-t--global--icon--color--status--success--default)" />
            ) : (
              <ExclamationCircleIcon color="var(--pf-t--global--icon--color--status--danger--default)" />
            )}
            <span className="crossclustermigration-target-step__ca-cluster-name">
              {clusterStatus.cluster}
            </span>
          </div>
          <div className="crossclustermigration-target-step__ca-status-body">
            <span>{clusterStatus.caVerified ? t('verified') : t('not verified')}</span>
            <span>
              {t('{{count}} certificates', {
                count: clusterStatus.certificateCount ?? 0,
              })}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CaTrustStatusCards;
