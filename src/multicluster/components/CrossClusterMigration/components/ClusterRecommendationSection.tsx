import { type FC, useMemo } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Button, ButtonVariant } from '@patternfly/react-core';
import { WrenchIcon } from '@patternfly/react-icons';

import useAdvisorRouteURL from '../hooks/useAdvisorRouteURL';
import useClusterRecommendation from '../hooks/useClusterRecommendation';
import ClusterRecommendationPanel from './ClusterRecommendationPanel';

type ClusterRecommendationSectionProps = {
  isClusterEligible?: (cluster: string) => boolean;
  onRecommendationSelect: (cluster: string) => void;
  vmQueryParams: {
    cluster: string;
    vmName: string;
    vmNamespace: string;
  };
};

const ClusterRecommendationSection: FC<ClusterRecommendationSectionProps> = ({
  isClusterEligible,
  onRecommendationSelect,
  vmQueryParams,
}) => {
  const { t } = useKubevirtTranslation();
  const [advisorBaseURL] = useAdvisorRouteURL();
  const {
    data: recData,
    error: recError,
    fetchRecommendation,
    loaded: recLoaded,
    loading: recLoading,
  } = useClusterRecommendation(advisorBaseURL, vmQueryParams);

  const eligibleRecommendationData = useMemo(() => {
    if (!recData || !isClusterEligible) return recData ?? null;

    const candidates = recData.candidates?.filter((candidate) =>
      isClusterEligible(candidate.cluster),
    );
    const recommendedCluster = recData.recommendation?.cluster;
    const recommendation = candidates?.some((candidate) => candidate.cluster === recommendedCluster)
      ? recData.recommendation
      : undefined;

    return {
      ...recData,
      candidates,
      recommendation,
    };
  }, [isClusterEligible, recData]);

  if (!advisorBaseURL) {
    return null;
  }

  return (
    <>
      <Button
        icon={<WrenchIcon />}
        isDisabled={recLoading}
        onClick={fetchRecommendation}
        variant={ButtonVariant.secondary}
      >
        {t('Get cluster recommendation')}
      </Button>
      <ClusterRecommendationPanel
        data={eligibleRecommendationData}
        error={recError}
        loaded={recLoaded}
        loading={recLoading}
        onSelectCluster={onRecommendationSelect}
      />
    </>
  );
};

export default ClusterRecommendationSection;
