import { type FC, useMemo } from 'react';
import { type Updater } from 'use-immer';

import { type V1beta1Plan } from '@forklift-ui/types';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getCluster } from '@multicluster/helpers/selectors';
import { useHubClusterName } from '@stolostron/multicluster-sdk';

import type useCaExchange from '../hooks/useCaExchange';
import TargetPlacementForm from './TargetPlacementForm';

import './TargetStep.scss';

type TargetStepProps = {
  advisorBaseURL: null | string;
  caExchange: ReturnType<typeof useCaExchange>;
  isAdvisorRouteLoaded: boolean;
  migrationPlan: V1beta1Plan;
  setMigrationPlan: Updater<V1beta1Plan>;
  vms: V1VirtualMachine[];
};

const TargetStep: FC<TargetStepProps> = ({
  advisorBaseURL,
  caExchange,
  isAdvisorRouteLoaded,
  migrationPlan,
  setMigrationPlan,
  vms,
}) => {
  const [hubClusterName] = useHubClusterName();
  const sourceCluster = getCluster(vms?.[0]) ?? hubClusterName;
  const sourceNamespace = getNamespace(vms?.[0]);

  const vmQueryParams = useMemo(
    () => ({
      cluster: sourceCluster,
      vmName: getName(vms?.[0]),
      vmNamespace: sourceNamespace,
    }),
    [sourceCluster, vms, sourceNamespace],
  );

  return (
    <TargetPlacementForm
      advisorBaseURL={advisorBaseURL}
      caExchange={caExchange}
      isAdvisorRouteLoaded={isAdvisorRouteLoaded}
      migrationPlan={migrationPlan}
      setMigrationPlan={setMigrationPlan}
      sourceCluster={sourceCluster}
      sourceNamespace={sourceNamespace}
      vmQueryParams={vmQueryParams}
    />
  );
};

export default TargetStep;
