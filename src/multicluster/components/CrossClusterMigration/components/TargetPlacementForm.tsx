import { type FC } from 'react';

import { Bullseye, Form, Split, SplitItem } from '@patternfly/react-core';
import { ArrowRightIcon } from '@patternfly/react-icons';

import type useCaExchange from '../hooks/useCaExchange';
import CaExchangeAlert from './CaExchangeAlert';
import ClusterRecommendationSection from './ClusterRecommendationSection';
import SourceInput from './SourceInput';
import TargetInput from './TargetInput';

type TargetPlacementFormProps = {
  advisorBaseURL: null | string;
  caExchange: ReturnType<typeof useCaExchange>;
  clustersOptions: Parameters<typeof TargetInput>[0]['clustersOptions'];
  isAdvisorRouteLoaded: boolean;
  isProxyCclmEnabled: (clusterName: string) => boolean;
  isSourceProxyCclmEnabled: boolean;
  isTargetProxyCclmEnabled: boolean;
  onClusterChange: (cluster: string) => void;
  onProjectChange: (project: string) => void;
  projectOptions: Parameters<typeof TargetInput>[0]['projectOptions'];
  projectsError?: Error | undefined;
  projectsLoaded: boolean;
  selectedClusterTarget: string;
  selectedProjectTarget: string;
  sourceCluster: string;
  sourceNamespace: string;
  vmQueryParams: Parameters<typeof ClusterRecommendationSection>[0]['vmQueryParams'];
};

const TargetPlacementForm: FC<TargetPlacementFormProps> = ({
  advisorBaseURL,
  caExchange,
  clustersOptions,
  isAdvisorRouteLoaded,
  isProxyCclmEnabled,
  isSourceProxyCclmEnabled,
  isTargetProxyCclmEnabled,
  onClusterChange,
  onProjectChange,
  projectOptions,
  projectsError,
  projectsLoaded,
  selectedClusterTarget,
  selectedProjectTarget,
  sourceCluster,
  sourceNamespace,
  vmQueryParams,
}) => {
  return (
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
  );
};

export default TargetPlacementForm;
