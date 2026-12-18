import { type FC, useMemo } from 'react';

import { PlanModel } from '@forklift-ui/types';
import StateHandler from '@kubevirt-utils/components/StateHandler/StateHandler';
import { getResourceUrl } from '@kubevirt-utils/resources/shared/resourceAccess';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { MTV_MIGRATION_NAMESPACE } from '@multicluster/components/CrossClusterMigration/constants';

import useOverviewScopeClusters from '../../hooks/useOverviewScopeClusters';
import CrossClusterMigrationPlansWidget from '../MigrationsWidget/components/CrossClusterMigrationPlansWidget';
import MTVNotInstalledCard from '../MigrationsWidget/components/MTVNotInstalledCard';
import useMTVPlans from '../MigrationsWidget/hooks/useMTVPlans';
import { filterCrossClusterPlansByScope } from '../MigrationsWidget/utils/filterCrossClusterPlansByScope';
import OverviewSection from '../OverviewSection/OverviewSection';
import OverviewSectionRow from '../OverviewSection/OverviewSectionRow';

const MTV_PLANS_LIST_PATH = getResourceUrl({
  activeNamespace: MTV_MIGRATION_NAMESPACE,
  model: PlanModel,
});

type MultiClusterMigrationStatusSectionProps = {
  cluster?: string;
  title: string;
};

const MultiClusterMigrationStatusSection: FC<MultiClusterMigrationStatusSectionProps> = ({
  cluster,
  title,
}) => {
  const { isMTVInstalled, loaded: mtvLoaded, loadError, plans } = useMTVPlans();
  const scopeClusters = useOverviewScopeClusters(cluster);
  const scopedPlans = useMemo(
    () => filterCrossClusterPlansByScope(plans, scopeClusters),
    [plans, scopeClusters],
  );

  return (
    <OverviewSection dataTestId="migration-status-section" title={title}>
      <OverviewSectionRow className="overview-section__row--single-column-wide">
        {!isMTVInstalled && <MTVNotInstalledCard />}
        {isMTVInstalled && (
          <StateHandler
            error={loadError}
            hasData={!isEmpty(scopedPlans)}
            inlineAccessDenied
            loaded={mtvLoaded}
          >
            <CrossClusterMigrationPlansWidget
              isLoading={!mtvLoaded}
              plans={scopedPlans}
              plansListPath={MTV_PLANS_LIST_PATH}
            />
          </StateHandler>
        )}
      </OverviewSectionRow>
    </OverviewSection>
  );
};

export default MultiClusterMigrationStatusSection;
