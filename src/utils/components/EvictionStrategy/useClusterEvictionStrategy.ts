import useKubevirtHyperconvergeConfiguration from '@kubevirt-utils/hooks/useKubevirtHyperconvergeConfiguration';
import { getHyperconvergedConfiguration } from '@kubevirt-utils/resources/hyperconverged/selectors';

import { EVICTION_STRATEGIES } from './constants';
import { type EvictionStrategyState } from './utils';

const useClusterEvictionStrategy = (cluster?: string): EvictionStrategyState => {
  const { hcConfig, hcError, hcLoaded } = useKubevirtHyperconvergeConfiguration(cluster);
  const clusterEvictionStrategy = getHyperconvergedConfiguration(hcConfig)?.evictionStrategy;
  const isResolved = Boolean(hcConfig) || hcLoaded;

  if (!isResolved || hcError) {
    return { error: hcError, evictionStrategy: undefined, isResolved: false };
  }

  return {
    error: undefined,
    evictionStrategy: clusterEvictionStrategy ?? EVICTION_STRATEGIES.None,
    isResolved: true,
  };
};

export default useClusterEvictionStrategy;
