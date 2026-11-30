import type { FC } from 'react';
import { useMemo } from 'react';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import HelpTextIcon from '@kubevirt-utils/components/HelpTextIcon/HelpTextIcon';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useNamespaceParam from '@kubevirt-utils/hooks/useNamespaceParam';
import { countVMsWithoutGuestAgent } from '@kubevirt-utils/resources/vmi/utils/guest-agent';
import useActiveClusterParam from '@multicluster/hooks/useActiveClusterParam';
import useIsACMPage from '@multicluster/useIsACMPage';
import { Card, CardBody, CardHeader, CardTitle, Grid } from '@patternfly/react-core';

import StatusCountItem from '../../shared/StatusCountItem';
import { countVMsWithoutPanicDetection } from '../utils/panicDetection';
import {
  buildGuestAgentNotReportingPath,
  buildPanicDetectionNotConfiguredPath,
} from '../utils/vmManagementToolsPaths';

import './health-card.scss';

type VMManagementToolsProps = {
  vms: V1VirtualMachine[];
};

const VMManagementTools: FC<VMManagementToolsProps> = ({ vms }) => {
  const { t } = useKubevirtTranslation();
  const namespace = useNamespaceParam();
  const cluster = useActiveClusterParam();
  const isACMPage = useIsACMPage();

  const vmsNotReporting = useMemo(() => countVMsWithoutGuestAgent(vms), [vms]);
  const vmsWithoutPanicDetection = useMemo(() => countVMsWithoutPanicDetection(vms), [vms]);

  const notReportingPath = useMemo(
    () => buildGuestAgentNotReportingPath(isACMPage, cluster, namespace),
    [isACMPage, cluster, namespace],
  );
  const panicNotConfiguredPath = useMemo(
    () => buildPanicDetectionNotConfiguredPath(isACMPage, cluster, namespace),
    [isACMPage, cluster, namespace],
  );

  if (vmsNotReporting === 0 && vmsWithoutPanicDetection === 0) {
    return null;
  }

  return (
    <Card
      className="vm-management-tools health-card"
      data-test="vm-management-tools-widget"
      isCompact
    >
      <CardHeader className="health-card__header">
        <CardTitle className="health-card__title">
          {t('VM management tools')}
          <HelpTextIcon
            bodyContent={t(
              'Monitors in-guest agents and virtual diagnostic devices needed for telemetry, graceful shutdowns, and crash detection.',
            )}
            helpIconClassName="health-card__help-icon"
          />
        </CardTitle>
      </CardHeader>
      <CardBody>
        <Grid className="status-count-grid vm-management-tools__metrics" hasGutter>
          <StatusCountItem
            count={vmsNotReporting}
            helpContent={t(
              'A VM will stop reporting if the guest agent is missing, the guest OS becomes unresponsive or the monitoring stack fails.',
            )}
            href={notReportingPath}
            label={t('Guest agent not reporting')}
            span={6}
          />
          <StatusCountItem
            count={vmsWithoutPanicDetection}
            helpContent={t(
              'Detects guest OS crashes and panics for crash reporting and diagnostics. Windows VMs without panic detection are listed so you can configure coverage before a crash.',
            )}
            href={panicNotConfiguredPath}
            label={t('Panic detection not configured')}
            span={6}
          />
        </Grid>
      </CardBody>
    </Card>
  );
};

export default VMManagementTools;
