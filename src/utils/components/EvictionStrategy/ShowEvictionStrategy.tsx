import type { FC } from 'react';
import { memo } from 'react';

import MutedTextSpan from '@kubevirt-utils/components/MutedTextSpan/MutedTextSpan';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Skeleton } from '@patternfly/react-core';

import useClusterEvictionStrategy from './useClusterEvictionStrategy';
import { getEffectiveEvictionStrategyState } from './utils';

type ShowEvictionStrategyProps = {
  cluster?: string;
  vmEvictionStrategy: string | undefined;
};

const ShowEvictionStrategy: FC<ShowEvictionStrategyProps> = ({ cluster, vmEvictionStrategy }) => {
  const { t } = useKubevirtTranslation();
  const clusterEvictionStrategyState = useClusterEvictionStrategy(cluster);
  const {
    error,
    evictionStrategy: effectiveEvictionStrategy,
    isResolved,
  } = getEffectiveEvictionStrategyState(vmEvictionStrategy, clusterEvictionStrategyState);

  if (error) return <MutedTextSpan text={t('Not available')} />;

  if (!isResolved)
    return <Skeleton screenreaderText={t('Loading eviction strategy')} width="100px" />;

  return <>{effectiveEvictionStrategy}</>;
};

export default memo(ShowEvictionStrategy);
