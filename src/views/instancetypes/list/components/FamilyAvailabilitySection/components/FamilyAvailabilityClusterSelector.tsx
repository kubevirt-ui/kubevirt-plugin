import React, { type FC, useState } from 'react';

import SelectToggle from '@kubevirt-utils/components/toggles/SelectToggle';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { modelToGroupVersionKind } from '@kubevirt-utils/models';
import { ManagedClusterModel } from '@multicluster/constants';
import { ResourceIcon } from '@openshift-console/dynamic-plugin-sdk';
import { Flex, Select, SelectOption, Skeleton } from '@patternfly/react-core';
import { useFleetClusterNames } from '@stolostron/multicluster-sdk';

type FamilyAvailabilityClusterSelectorProps = {
  onClusterChange: (cluster: string) => void;
  selectedCluster: string | undefined;
};

const FamilyAvailabilityClusterSelector: FC<FamilyAvailabilityClusterSelectorProps> = ({
  onClusterChange,
  selectedCluster,
}) => {
  const { t } = useKubevirtTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [allClusterNames, allClustersLoaded] = useFleetClusterNames();

  const onToggle = () => setIsOpen((open) => !open);

  const onSelect = (_?: React.MouseEvent<Element, MouseEvent>, newValue?: string) => {
    if (newValue) {
      onClusterChange(newValue);
    }
    onToggle();
  };

  return (
    <Flex
      alignItems={{ default: 'alignItemsCenter' }}
      className="pf-v6-u-mb-md family-availability-section__cluster-row"
      data-test="family-availability-cluster-selector"
      gap={{ default: 'gapSm' }}
    >
      {t('Cluster')}:
      <div className="family-availability-section__cluster-select">
        {!allClustersLoaded ? (
          <Skeleton height="2.25rem" width="16rem" />
        ) : (
          <Select
            toggle={SelectToggle({
              'data-test-id': 'family-availability-cluster-select',
              isExpanded: isOpen,
              onClick: onToggle,
              selected: selectedCluster || t('Select cluster'),
            })}
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            onSelect={onSelect}
            selected={selectedCluster}
          >
            {allClusterNames?.map((clusterName) => (
              <SelectOption key={clusterName} value={clusterName}>
                <ResourceIcon groupVersionKind={modelToGroupVersionKind(ManagedClusterModel)} />{' '}
                {clusterName}
              </SelectOption>
            ))}
          </Select>
        )}
      </div>
    </Flex>
  );
};

export default FamilyAvailabilityClusterSelector;
