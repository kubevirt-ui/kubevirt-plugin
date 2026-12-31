import { type FC, useMemo } from 'react';

import { AlertType } from '@kubevirt-utils/components/AlertsCard/utils/types';
import { healthStateMapping } from '@kubevirt-utils/components/HealthState/utils';
import { getAlertsPath } from '@kubevirt-utils/constants/prometheus';
import { isForbiddenError } from '@kubevirt-utils/errors/clusterMetricsAccess';
import useInfrastructureAlerts from '@kubevirt-utils/hooks/useInfrastructureAlerts/useInfrastructureAlerts';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { HealthState, useActivePerspective } from '@openshift-console/dynamic-plugin-sdk';
import { Card, CardBody, CardHeader, CardTitle, Skeleton } from '@patternfly/react-core';

import { HEALTH_ALERTS_URL_PARAMS } from '../../../../../../dashboard-extensions/KubevirtHealthPopup/utils/utils';
import { useKubeVirtOverviewClusterCsv } from '../../context/KubeVirtOverviewClusterCsvContext';
import { getUpdateAvailableActions } from './getUpdateAvailableActions';
import OpenShiftVirtualizationWidgetBody from './OpenShiftVirtualizationWidgetBody';
import { useCNVHealth } from './useCNVHealth';
import { useCNVUpdate } from './useCNVUpdate';
import { getHealthStateToMessage, NBSP } from './utils';

import './OpenShiftVirtualizationWidget.scss';

type OpenShiftVirtualizationWidgetProps = {
  cluster?: string;
  isAllClustersPage?: boolean;
  metricsUnavailable?: boolean;
};

const OpenShiftVirtualizationWidget: FC<OpenShiftVirtualizationWidgetProps> = ({
  cluster,
  isAllClustersPage,
  metricsUnavailable,
}) => {
  const { t } = useKubevirtTranslation();
  const [perspective] = useActivePerspective();
  const { installedCSV, loaded: csvLoaded, loadErrors: csvError } = useKubeVirtOverviewClusterCsv();
  const { error: alertsError, loaded: alertsLoaded, numberOfAlerts } = useInfrastructureAlerts();
  const {
    criticalClusters,
    criticalCount,
    degradedClusters,
    degradedCount,
    error: healthError,
    healthState,
    loaded: healthLoaded,
  } = useCNVHealth(cluster, isAllClustersPage);
  const { isSpokeCluster, operatorLink, operatorLinkExternal, updateAvailable } = useCNVUpdate(
    cluster,
    isAllClustersPage,
  );

  const version = installedCSV?.spec?.version;
  const statusIcon = healthStateMapping[healthState]?.icon;
  const healthMessages = getHealthStateToMessage(t);
  const statusMessage = healthMessages[healthState] ?? healthMessages[HealthState.NOT_AVAILABLE];
  const alertsForbidden = isForbiddenError(alertsError);
  const healthForbidden = isForbiddenError(healthError);
  const csvForbidden = isForbiddenError(csvError);
  const csvSettled = csvLoaded || Boolean(csvError);

  const isLoading = isAllClustersPage
    ? !healthLoaded && !healthForbidden
    : !csvSettled || (!alertsLoaded && !alertsForbidden) || (!healthLoaded && !healthForbidden);
  const alertsPath = isAllClustersPage
    ? undefined
    : getAlertsPath(perspective, undefined, `${HEALTH_ALERTS_URL_PARAMS}${AlertType.Critical}`);

  const subtitleContent = useMemo(() => {
    if (isAllClustersPage) {
      return NBSP;
    }
    if (!csvSettled) {
      return <Skeleton width="50%" />;
    }
    if (csvForbidden) {
      return NBSP;
    }
    return t('Installed version {{version}}', { version: version ?? t('Unknown') });
  }, [isAllClustersPage, csvSettled, csvForbidden, version, t]);

  return (
    <Card
      className="openshift-virtualization-widget"
      data-test="openshift-virtualization-widget"
      isCompact
    >
      <CardHeader
        actions={getUpdateAvailableActions({
          isSpokeCluster,
          operatorLink,
          operatorLinkExternal,
          updateAvailable,
        })}
      >
        <CardTitle>{t('OpenShift Virtualization')}</CardTitle>
      </CardHeader>
      <CardBody>
        <div className="openshift-virtualization-widget__subtitle">{subtitleContent}</div>
        <OpenShiftVirtualizationWidgetBody
          alertsError={alertsError}
          alertsPath={alertsPath}
          criticalClusters={criticalClusters}
          criticalCount={criticalCount}
          csvError={csvError}
          degradedClusters={degradedClusters}
          degradedCount={degradedCount}
          healthError={healthError}
          healthForbidden={healthForbidden}
          isAllClustersPage={isAllClustersPage}
          isLoading={isLoading}
          metricsUnavailable={metricsUnavailable}
          numberOfAlerts={numberOfAlerts}
          statusIcon={statusIcon}
          statusMessage={statusMessage}
        />
      </CardBody>
    </Card>
  );
};

export default OpenShiftVirtualizationWidget;
