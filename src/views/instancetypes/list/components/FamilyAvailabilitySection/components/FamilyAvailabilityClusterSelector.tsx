import React, { type FC } from 'react';

import SelectCluster from '@kubevirt-utils/components/CreateProjectModal/components/SelectCluster';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Flex } from '@patternfly/react-core';

type FamilyAvailabilityClusterSelectorProps = {
  onClusterChange: (cluster: string) => void;
  selectedCluster: string | undefined;
};

const FamilyAvailabilityClusterSelector: FC<FamilyAvailabilityClusterSelectorProps> = ({
  onClusterChange,
  selectedCluster,
}) => {
  const { t } = useKubevirtTranslation();

  return (
    <Flex
      alignItems={{ default: 'alignItemsCenter' }}
      className="pf-v6-u-mb-md"
      data-test="family-availability-cluster-selector"
      gap={{ default: 'gapSm' }}
    >
      {t('Cluster')}:
      <SelectCluster
        selectedCluster={selectedCluster ?? ''}
        setSelectedCluster={onClusterChange}
      />
    </Flex>
  );
};

export default FamilyAvailabilityClusterSelector;