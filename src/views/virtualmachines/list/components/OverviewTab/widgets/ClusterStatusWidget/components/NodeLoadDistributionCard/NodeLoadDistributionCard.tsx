import type { FC } from 'react';
import { useMemo } from 'react';

import { NodeModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getResourceUrl } from '@kubevirt-utils/resources/shared/resourceAccess';
import { getNoDataAvailableMessage } from '@kubevirt-utils/utils/utils';
import useManagedClusterConsoleURLs from '@multicluster/hooks/useManagedClusterConsoleURLs';
import { buildSpokeConsoleUrl } from '@multicluster/urls/vmUrls';
import { Skeleton } from '@patternfly/react-core';

import useCanListNodes from '../../../../hooks/useCanListNodes';
import DistributionBarChart from '../../../shared/DistributionBarChart/DistributionBarChart';
import ViewAllLink from '../../../shared/ViewAllLink';
import { TOP_N } from '../../hooks/clusterMetricConstants';
import { useNodeLoadDistributionData } from '../../hooks/useNodeLoadDistributionData';
import TwoColumnCard from '../TwoColumnCard/TwoColumnCard';
import useDeschedulerDisplay from './useDeschedulerDisplay';

type NodeLoadDistributionCardProps = {
  cluster?: string;
  metricsUnavailable?: boolean;
};

const NODES_PATH = `${getResourceUrl({ model: NodeModel })}?roles=worker`;

const NodeLoadDistributionCard: FC<NodeLoadDistributionCardProps> = ({
  cluster,
  metricsUnavailable,
}) => {
  const { t } = useKubevirtTranslation();
  const [canListNodes, accessReviewLoading] = useCanListNodes();
  const {
    buckets,
    deschedulerLoaded,
    deschedulerStatus,
    distributionScore,
    items,
    loaded,
    totalNodeCount,
  } = useNodeLoadDistributionData(cluster);
  const { icon, label } = useDeschedulerDisplay(deschedulerStatus);
  const { isSpokeCluster, spokeConsoleURL } = useManagedClusterConsoleURLs(cluster);

  const { nodesHref, nodesLinkPath } = useMemo(() => {
    if (isSpokeCluster) {
      return {
        nodesHref: buildSpokeConsoleUrl(spokeConsoleURL, NODES_PATH),
        nodesLinkPath: undefined,
      };
    }
    return { nodesHref: undefined, nodesLinkPath: NODES_PATH };
  }, [isSpokeCluster, spokeConsoleURL]);

  if (!accessReviewLoading && !canListNodes) {
    return null;
  }

  return (
    <TwoColumnCard
      bottomLeftContent={
        <div className="two-column-card__descheduler">
          <span className="two-column-card__descheduler-label">{t('Descheduler status')}</span>
          {!deschedulerLoaded ? (
            <Skeleton width="80px" />
          ) : (
            <>
              {icon}
              <span className="two-column-card__descheduler-value">{label}</span>
            </>
          )}
        </div>
      }
      gridColumns="1fr 1fr"
      headerActions={<ViewAllLink href={nodesHref} linkPath={nodesLinkPath} />}
      isLoading={!loaded}
      items={items}
      leftContent={
        <DistributionBarChart
          buckets={buckets}
          helpContent={t(
            'Measures how evenly the workload is spread across nodes. 100% means perfectly balanced, 0% means all load is concentrated on a few nodes.',
          )}
          title={t('Distribution score {{score}}%', { score: distributionScore })}
        />
      }
      nameHeader={t('Node name')}
      noDataMessage={metricsUnavailable ? getNoDataAvailableMessage(t) : undefined}
      rightTitle={
        totalNodeCount > TOP_N
          ? t('Top {{topNodesCount}} nodes by load', { topNodesCount: TOP_N })
          : t('Top nodes by load')
      }
      scoreHeader={t('Load')}
      title={t('Node load distribution')}
    />
  );
};

export default NodeLoadDistributionCard;
