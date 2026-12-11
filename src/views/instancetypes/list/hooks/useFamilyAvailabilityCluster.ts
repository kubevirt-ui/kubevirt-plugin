import { useCallback, useState } from 'react';

import useClusterParam from '@multicluster/hooks/useClusterParam';
import useIsACMPage from '@multicluster/useIsACMPage';
import { useFleetClusterNames, useHubClusterName } from '@stolostron/multicluster-sdk';

type UseFamilyAvailabilityCluster = () => {
  cluster: string | undefined;
  hasUserSelectedCluster: boolean;
  onClusterChange: (cluster: string) => void;
  selectedCluster: string | undefined;
  showClusterSelector: boolean;
};

const useFamilyAvailabilityCluster: UseFamilyAvailabilityCluster = () => {
  const isACMPage = useIsACMPage();
  const clusterParam = useClusterParam();
  const [hubClusterName] = useHubClusterName();
  const [clusterNames, fleetLoaded] = useFleetClusterNames();
  const [selected, setSelected] = useState<string>();

  const onClusterChange = useCallback((newCluster: string) => setSelected(newCluster), []);

  const fleetCount = clusterNames?.length ?? 0;

  if (!isACMPage) {
    return {
      cluster: clusterParam,
      hasUserSelectedCluster: false,
      onClusterChange,
      selectedCluster: undefined,
      showClusterSelector: false,
    };
  }

  // Hub-less / single-cluster OpenShift: no ManagedCluster fleet, so skip the ACM selector.
  if (fleetLoaded && fleetCount === 0) {
    return {
      cluster: clusterParam ?? hubClusterName,
      hasUserSelectedCluster: false,
      onClusterChange,
      selectedCluster: undefined,
      showClusterSelector: false,
    };
  }

  const showClusterSelector = fleetCount > 1;
  const defaultCluster =
    clusterParam ?? hubClusterName ?? (fleetCount === 1 ? clusterNames?.[0] : undefined);
  const selectedCluster = selected ?? defaultCluster;

  return {
    cluster: selectedCluster,
    hasUserSelectedCluster: selected !== undefined,
    onClusterChange,
    selectedCluster: showClusterSelector ? selectedCluster : undefined,
    showClusterSelector,
  };
};

export default useFamilyAvailabilityCluster;
