import { type FC, useCallback, useEffect } from 'react';
import { type Updater } from 'use-immer';

import { type V1beta1Plan } from '@forklift-ui/types';
import StateHandler from '@kubevirt-utils/components/StateHandler/StateHandler';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  getTargetNamespace,
  getTargetProviderName,
} from '@kubevirt-utils/resources/plan/selectors';
import { getName, getNamespace, getUID } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { Bullseye, Form, Split, SplitItem, Title } from '@patternfly/react-core';
import { ArrowRightIcon } from '@patternfly/react-icons';

import { getClusterFromProvider } from '../providerUtils';

import type useCaExchange from '../hooks/useCaExchange';
import useClustersAndProjects from '../hooks/useClustersAndProjects';
import CaExchangeAlert from './CaExchangeAlert';
import ClusterRecommendationSection from './ClusterRecommendationSection';
import SourceInput from './SourceInput';
import TargetInput from './TargetInput';

import './TargetStep.scss';

type TargetPlacementFormProps = {
  advisorBaseURL: null | string;
  caExchange: ReturnType<typeof useCaExchange>;
  isAdvisorRouteLoaded: boolean;
  migrationPlan: V1beta1Plan;
  setMigrationPlan: Updater<V1beta1Plan>;
  sourceCluster: string;
  sourceNamespace: string;
  vmQueryParams: Parameters<typeof ClusterRecommendationSection>[0]['vmQueryParams'];
};

const TargetPlacementForm: FC<TargetPlacementFormProps> = ({
  advisorBaseURL,
  caExchange,
  isAdvisorRouteLoaded,
  migrationPlan,
  setMigrationPlan,
  sourceCluster,
  sourceNamespace,
  vmQueryParams,
}) => {
  const { t } = useKubevirtTranslation();

  const selectedProviderTarget = getTargetProviderName(migrationPlan);
  const selectedClusterTarget = getClusterFromProvider(selectedProviderTarget);
  const selectedProjectTarget = getTargetNamespace(migrationPlan);

  const {
    clustersError,
    clustersLoaded,
    clustersOptions,
    getProviderFromClusterName,
    isProxyCclmEnabled,
    projectOptions,
    projectsError,
    projectsLoaded,
    providers,
  } = useClustersAndProjects(sourceCluster, selectedClusterTarget);

  const isSourceProxyCclmEnabled = isProxyCclmEnabled(sourceCluster);
  const isTargetProxyCclmEnabled = isProxyCclmEnabled(selectedClusterTarget);

  useEffect(() => {
    if (!clustersOptions?.length || selectedProviderTarget) return;

    setMigrationPlan((plan) => {
      const sourceProvider = getProviderFromClusterName(sourceCluster);
      plan.spec.provider.source.name = getName(sourceProvider);
      plan.spec.provider.source.uid = getUID(sourceProvider);
      plan.spec.provider.source.namespace = getNamespace(sourceProvider);
    });
  }, [
    clustersOptions,
    setMigrationPlan,
    selectedProviderTarget,
    sourceCluster,
    getProviderFromClusterName,
  ]);

  const onClusterChange = useCallback(
    (newClusterTarget: string) => {
      setMigrationPlan((plan) => {
        const selectedProvider = getProviderFromClusterName(newClusterTarget);
        plan.spec.provider.destination.name = getName(selectedProvider);
        plan.spec.provider.destination.namespace = getNamespace(selectedProvider);
        plan.spec.provider.destination.uid = getUID(selectedProvider);
      });
    },
    [setMigrationPlan, getProviderFromClusterName],
  );

  const onProjectChange = useCallback(
    (newProjectTarget: string) => {
      setMigrationPlan((plan) => {
        plan.spec.targetNamespace = newProjectTarget;
      });
    },
    [setMigrationPlan],
  );

  return (
    <StateHandler error={clustersError} hasData={!isEmpty(providers)} loaded={clustersLoaded}>
      <Title className="cross-cluster-migration-title" headingLevel="h2" size="lg">
        {t('Target placement')}
      </Title>
      <Form>
        <Split hasGutter>
          <SourceInput
            clustersOptions={clustersOptions}
            sourceCluster={sourceCluster}
            sourceNamespace={sourceNamespace}
          />
          <SplitItem>
            <Bullseye>
              <ArrowRightIcon />
            </Bullseye>
          </SplitItem>
          <TargetInput
            clustersOptions={clustersOptions}
            onClusterChange={onClusterChange}
            onProjectChange={onProjectChange}
            projectOptions={projectOptions}
            projectsError={projectsError}
            projectsLoaded={projectsLoaded}
            selectedClusterTarget={selectedClusterTarget}
            selectedProjectTarget={selectedProjectTarget}
          />
        </Split>

        <CaExchangeAlert
          advisorBaseURL={advisorBaseURL}
          caExchange={caExchange}
          isAdvisorRouteLoaded={isAdvisorRouteLoaded}
          isSourceProxyCclmEnabled={isSourceProxyCclmEnabled}
          isTargetProxyCclmEnabled={isTargetProxyCclmEnabled}
          selectedClusterTarget={selectedClusterTarget}
          sourceCluster={sourceCluster}
        />

        <ClusterRecommendationSection
          isClusterEligible={isProxyCclmEnabled}
          onRecommendationSelect={onClusterChange}
          vmQueryParams={vmQueryParams}
        />
      </Form>
    </StateHandler>
  );
};

export default TargetPlacementForm;
