/* Copyright Contributors to the Open Cluster Management project */
import type { FC } from 'react';
import { useNavigate } from 'react-router';
import { useImmer } from 'use-immer';

import type { V1beta1NetworkMap, V1beta1Plan, V1beta1StorageMap } from '@forklift-ui/types';
import { PlanModel } from '@forklift-ui/types';
import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import ErrorAlert from '@kubevirt-utils/components/ErrorAlert/ErrorAlert';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  getTargetNamespace,
  getTargetProviderName,
} from '@kubevirt-utils/resources/plan/selectors';
import { getResourceUrl } from '@kubevirt-utils/resources/shared/resourceAccess';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { getCluster } from '@multicluster/helpers/selectors';
import {
  Alert,
  Button,
  ButtonVariant,
  Wizard,
  WizardHeader,
  WizardStep,
} from '@patternfly/react-core';
import { useHubClusterName } from '@stolostron/multicluster-sdk';

import ReadinessStep from './components/ReadinessStep';
import TargetStep from './components/TargetStep';
import useAdvisorRouteURL from './hooks/useAdvisorRouteURL';
import useCaExchange from './hooks/useCaExchange';
import useCrossClusterMigrationSubmit from './hooks/useCrossClusterMigrationSubmit';
import useProxyCclmEligibility from './hooks/useProxyCclmEligibility';
import { getInitialMigrationPlan } from './migrationPlanUtils';
import { getClusterFromProvider } from './providerUtils';

import './CrossClusterMigration.scss';

const CrossClusterMigrationWizard: FC<{
  close: () => void;
  vms: V1VirtualMachine[];
}> = ({ close, vms }) => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();

  const [migrationPlan, setMigrationPlan] = useImmer<V1beta1Plan>(getInitialMigrationPlan(vms));
  const [networkMap, setNetworkMap] = useImmer<V1beta1NetworkMap>(null);
  const [storageMap, setStorageMap] = useImmer<V1beta1StorageMap>(null);

  const [advisorBaseURL, advisorRouteLoaded] = useAdvisorRouteURL();
  const [hubClusterName] = useHubClusterName();
  const sourceCluster = getCluster(vms?.[0]) ?? hubClusterName;
  const targetCluster = getClusterFromProvider(getTargetProviderName(migrationPlan));
  const { isCaExchangeRequired } = useProxyCclmEligibility(sourceCluster, targetCluster);
  const caExchange = useCaExchange(
    advisorBaseURL,
    advisorRouteLoaded,
    sourceCluster,
    targetCluster,
  );

  const { error, isSubmitting, onSubmit, success } = useCrossClusterMigrationSubmit(
    migrationPlan,
    setMigrationPlan,
    storageMap,
    networkMap,
  );

  return (
    <Wizard
      header={
        <WizardHeader
          closeButtonAriaLabel={t('Close header')}
          description={t(
            'Choose the target location for your VirtualMachines, then adjust your migration plan if necessary',
          )}
          isCloseHidden={true}
          onClose={close}
          title={t('Migrate VirtualMachines')}
        />
      }
      onClose={close}
      onSave={onSubmit}
    >
      <WizardStep
        footer={{
          isNextDisabled:
            isEmpty(getTargetNamespace(migrationPlan)) ||
            isEmpty(getTargetProviderName(migrationPlan)) ||
            (isCaExchangeRequired && !caExchange.isReady),
        }}
        id="wizard-migration-target"
        name={t('Target placement')}
      >
        <TargetStep
          advisorBaseURL={advisorBaseURL}
          caExchange={caExchange}
          isAdvisorRouteLoaded={advisorRouteLoaded}
          migrationPlan={migrationPlan}
          setMigrationPlan={setMigrationPlan}
          vms={vms}
        />
      </WizardStep>
      <WizardStep
        footer={{
          isNextDisabled: isSubmitting || success,
          nextButtonProps: { isLoading: isSubmitting },
          nextButtonText: t('Migrate'),
        }}
        id="wizard-migration-readiness"
        name={t('Migration readiness')}
      >
        <ReadinessStep
          migrationPlan={migrationPlan}
          networkMap={networkMap}
          setMigrationPlan={setMigrationPlan}
          setNetworkMap={setNetworkMap}
          setStorageMap={setStorageMap}
          storageMap={storageMap}
          vms={vms}
        />

        {error && <ErrorAlert error={error} />}
        {success && (
          <Alert title={t('Migration plan created')} variant="success">
            <p>{t('The migration plan has been created successfully')}</p>
            <Button
              onClick={() => {
                navigate(getResourceUrl({ model: PlanModel, resource: migrationPlan }));
                close();
              }}
              variant={ButtonVariant.link}
            >
              {t('View migration plan')}
            </Button>
          </Alert>
        )}
      </WizardStep>
    </Wizard>
  );
};

export default CrossClusterMigrationWizard;
