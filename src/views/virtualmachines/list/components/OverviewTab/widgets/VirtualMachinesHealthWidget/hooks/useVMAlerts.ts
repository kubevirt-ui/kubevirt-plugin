import { useMemo } from 'react';

import { AlertType } from '@kubevirt-utils/components/AlertsCard/utils/types';
import { KUBEVIRT } from '@kubevirt-utils/constants/constants';
import { OPERATOR_LABEL_KEY } from '@kubevirt-utils/constants/prometheus';
import { ALL_NAMESPACES_SESSION_KEY } from '@kubevirt-utils/hooks/constants';
import useAlerts from '@kubevirt-utils/hooks/useAlerts/useAlerts';
import useNamespaceParam from '@kubevirt-utils/hooks/useNamespaceParam';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import { type Alert, AlertSeverity, AlertStates } from '@openshift-console/dynamic-plugin-sdk';

import useOverviewScopeClusters from '../../../hooks/useOverviewScopeClusters';

type VMAlertCounts = Record<AlertType, number> & {
  error: Error | unknown;
  loaded: boolean;
};

const isVMRelatedAlert = (alert: Alert, namespace?: string): boolean => {
  if (alert?.labels?.[OPERATOR_LABEL_KEY] !== KUBEVIRT) return false;
  if (alert?.state !== AlertStates.Firing) return false;
  if (namespace && namespace !== ALL_NAMESPACES_SESSION_KEY) {
    return alert?.labels?.namespace === namespace;
  }
  return true;
};

const countBySeverity = (alerts: Alert[]): Record<AlertType, number> => {
  const counts: Record<AlertType, number> = {
    [AlertType.Critical]: 0,
    [AlertType.Info]: 0,
    [AlertType.Warning]: 0,
  };
  if (alerts)
    for (const alert of alerts) {
      const severity = alert.labels?.severity;
      if (severity === AlertSeverity.Critical) counts[AlertType.Critical]++;
      else if (severity === AlertSeverity.Warning) counts[AlertType.Warning]++;
      else if (severity === AlertSeverity.Info) counts[AlertType.Info]++;
    }
  return counts;
};

const isAlertInScope = (
  alert: Alert,
  namespace: string,
  scopeClusters: string[] | undefined,
): boolean => {
  const alertCluster = alert.labels?.cluster;
  const isAlertClusterInScope =
    (scopeClusters ?? [])?.length > 1
      ? Boolean(alertCluster && scopeClusters?.includes(alertCluster))
      : true;
  return isVMRelatedAlert(alert, namespace) && isAlertClusterInScope;
};

const useVMAlerts = (vmNames?: string[]): VMAlertCounts => {
  const { alerts, error, loaded } = useAlerts();
  const namespace = useNamespaceParam();
  const cluster = useClusterParam();
  const scopeClusters = useOverviewScopeClusters(cluster);

  const vmAlerts = useMemo(
    () => alerts?.filter((alert) => isAlertInScope(alert, namespace ?? '', scopeClusters)),
    [alerts, namespace, scopeClusters],
  );

  const folderFilteredAlerts = useMemo(() => {
    if (!vmNames) return vmAlerts;
    const nameSet = new Set(vmNames);
    return vmAlerts?.filter((alert) => {
      const vmName = alert.labels?.name ?? alert.labels?.vmName;
      if (!vmName) {
        return true;
      }
      return nameSet.has(vmName);
    });
  }, [vmAlerts, vmNames]);

  return useMemo(
    () => ({
      ...countBySeverity(folderFilteredAlerts),
      error,
      loaded,
    }),
    [folderFilteredAlerts, loaded, error],
  );
};

export default useVMAlerts;
