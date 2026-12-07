import type { FC } from 'react';
import { useEffect, useMemo, useRef } from 'react';

import VmNotRunning from '@kubevirt-utils/components/Consoles/components/VmNotRunning';
import { KUBEVIRT_UI_VNC_LOG_LEVEL_LABEL } from '@kubevirt-utils/components/Consoles/components/vnc-console/utils/constants';
import { isVncLogLevel } from '@kubevirt-utils/components/Consoles/components/vnc-console/utils/util';
import Consoles from '@kubevirt-utils/components/Consoles/Consoles';
import { getConsoleBasePath } from '@kubevirt-utils/components/Consoles/utils/utils';
import { logVMConsoleOpened } from '@kubevirt-utils/extensions/telemetry/dashboard';
import { TELEMETRY_CONSOLE_SESSION_TYPE } from '@kubevirt-utils/extensions/telemetry/utils/telemetry-event-constants';
import { getLabel, getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import useVMI from '@kubevirt-utils/resources/vm/hooks/useVMI';
import { isWindows } from '@kubevirt-utils/resources/vm/utils/operation-system/operationSystem';
import { isHeadlessMode } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { getCluster } from '@multicluster/helpers/selectors';
import useK8sBaseAPIPath from '@multicluster/hooks/useK8sBaseAPIPath';
import { Bullseye, PageSection, Spinner } from '@patternfly/react-core';
import type { NavPageComponentProps } from '@virtualmachines/details/utils/types';

import { isRunning } from '../../../utils/utils';
import { isStopped } from '../../../utils/virtualMachineStatuses';

const VirtualMachineConsolePage: FC<NavPageComponentProps> = ({ obj: vm }) => {
  const consoleOpenedRef = useRef(false);

  useEffect(() => {
    if (!consoleOpenedRef.current && vm) {
      consoleOpenedRef.current = true;
      logVMConsoleOpened(
        isWindows(vm) ? TELEMETRY_CONSOLE_SESSION_TYPE.RDP : TELEMETRY_CONSOLE_SESSION_TYPE.VNC,
      );
    }
  }, [vm]);

  const cluster = getCluster(vm);
  const name = getName(vm);
  const namespace = getNamespace(vm);

  const [apiPath, apiPathLoaded] = useK8sBaseAPIPath(cluster);

  const { vmi, vmiLoaded } = useVMI(name, namespace, cluster, isRunning(vm));

  const loading = !apiPathLoaded || !vmiLoaded;
  const notRunning = vmiLoaded && (!vmi || isStopped(vm));

  return useMemo(() => {
    if (notRunning) {
      return <VmNotRunning />;
    }

    if (loading)
      return (
        <Bullseye>
          <Spinner />
        </Bullseye>
      );
    const logLevelLabel = getLabel(vm, KUBEVIRT_UI_VNC_LOG_LEVEL_LABEL);
    return (
      <PageSection className="virtual-machine-console-page-section" hasBodyWrapper={false}>
        <Consoles
          consoleContainerClass="virtual-machine-console-page"
          isHeadlessMode={isHeadlessMode(vmi)}
          isVmRunning={true}
          isWindowsVM={isWindows(vmi)}
          path={getConsoleBasePath({
            apiPath,
            name,
            namespace,
          })}
          vmCluster={cluster}
          vmName={name}
          vmNamespace={namespace}
          vncLogLevel={isVncLogLevel(logLevelLabel) ? logLevelLabel : false}
        />
      </PageSection>
    );
  }, [apiPath, cluster, loading, name, namespace, notRunning, vmi, vm]);
};

export default VirtualMachineConsolePage;
