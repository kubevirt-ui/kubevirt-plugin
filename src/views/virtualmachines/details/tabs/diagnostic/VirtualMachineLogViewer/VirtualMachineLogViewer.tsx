import { type JSX } from 'react';

import { type V1Devices, type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import { getChangedGuestSystemAccessLog } from '@kubevirt-utils/components/PendingChanges/utils/hardwareChanges';
import { DISABLED_GUEST_SYSTEM_LOGS_ACCESS } from '@kubevirt-utils/hooks/useFeatures/constants';
import { useFeatures } from '@kubevirt-utils/hooks/useFeatures/useFeatures';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { useVMIAndPodForVM } from '@kubevirt-utils/resources/vm/hooks/useVMIAndPodForVM';
import { getDevices } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { getCluster } from '@multicluster/helpers/selectors';
import { Bullseye, spinnerSize } from '@patternfly/react-core';
import { isRunning } from '@virtualmachines/utils/utils';

import { GUEST_CONSOLE_LOG_CONTAINER_NAME } from './constants';
import useVirtualMachineLogData from './hooks/useVirtualMachineLogData';
import VirtualMachineBasicLogViewer from './VirtualMachineBasicLogViewer/VirtualMachineBasicLogViewer';

type VirtualMachineLogViewerProps = {
  connect?: boolean;
  vm: V1VirtualMachine;
};

const VirtualMachineLogViewer = ({ connect, vm }: VirtualMachineLogViewerProps): JSX.Element => {
  const { t } = useKubevirtTranslation();
  const { loaded, pod, vmi } = useVMIAndPodForVM(getName(vm), getNamespace(vm), getCluster(vm));
  const { featureEnabled: isClusterDisabledGuestSystemLogs } = useFeatures(
    DISABLED_GUEST_SYSTEM_LOGS_ACCESS,
  );

  const isDisabledAtVM =
    (getDevices(vm) as V1Devices & { logSerialConsole: boolean })?.logSerialConsole === false &&
    !isClusterDisabledGuestSystemLogs;

  const isNeededRestart = getChangedGuestSystemAccessLog(vm, vmi);

  const isPodLogContainerExist = Boolean(
    pod?.spec?.initContainers?.find(
      (container) => container?.name === GUEST_CONSOLE_LOG_CONTAINER_NAME,
    ),
  );

  const { data }: { data: string[] } = useVirtualMachineLogData({
    connect: connect && isPodLogContainerExist,
    pod,
  });

  if (!loaded) {
    return (
      <Bullseye>
        <Loading size={spinnerSize.xl} />
      </Bullseye>
    );
  }

  if (!isRunning(vm)) {
    return <Bullseye>{t('Virtual machine is not running')}</Bullseye>;
  }

  if (isClusterDisabledGuestSystemLogs) {
    return <Bullseye>{t('Guest system logs are disabled at cluster')}</Bullseye>;
  }

  if (isNeededRestart || !isPodLogContainerExist) {
    return <Bullseye>{t('Guest system logs not ready. Restart required')}</Bullseye>;
  }

  if (isDisabledAtVM) {
    return <Bullseye>{t('Guest system logs are disabled at VirtualMachine')}</Bullseye>;
  }

  return <VirtualMachineBasicLogViewer data={data} vmi={vmi} />;
};

export default VirtualMachineLogViewer;
