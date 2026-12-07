import { type FC, useMemo, useRef } from 'react';

import AlertsCard from '@kubevirt-utils/components/AlertsCard/AlertsCard';
import useContainerWidth from '@kubevirt-utils/hooks/useContainerWidth';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { useVMIAndPodForVM } from '@kubevirt-utils/resources/vm/hooks/useVMIAndPodForVM';
import { useGuestOS } from '@kubevirt-utils/resources/vmi/hooks/useGuestOS';
import { getCluster } from '@multicluster/helpers/selectors';
import { Grid, GridItem, PageSection } from '@patternfly/react-core';
import { type NavPageComponentProps } from '@virtualmachines/details/utils/types';

import VirtualMachinesOverviewTabActiveUser from './components/VirtualMachinesOverviewTabActiveUser/VirtualMachinesOverviewTabActiveUser';
import VirtualMachinesOverviewTabDetails from './components/VirtualMachinesOverviewTabDetails/VirtualMachinesOverviewTabDetails';
import VirtualMachinesOverviewTabDisks from './components/VirtualMachinesOverviewTabDisks/VirtualMachinesOverviewTabDisks';
import VirtualMachinesOverviewTabFilesystem from './components/VirtualMachinesOverviewTabFilesystem/VirtualMachinesOverviewTabFilesystem';
import VirtualMachinesOverviewTabGeneral from './components/VirtualMachinesOverviewTabGeneral/VirtualMachinesOverviewTabGeneral';
import VirtualMachinesOverviewTabHardwareDevices from './components/VirtualMachinesOverviewTabHardwareDevices/VirtualMachinesOverviewTabHardwareDevices';
import VirtualMachinesOverviewTabNetworkInterfaces from './components/VirtualMachinesOverviewTabNetworkInterfaces/VirtualMachinesOverviewTabNetworkInterfaces';
import VirtualMachinesOverviewTabService from './components/VirtualMachinesOverviewTabService/VirtualMachinesOverviewTabService';
import VirtualMachinesOverviewTabSnapshots from './components/VirtualMachinesOverviewTabSnapshots/VirtualMachinesOverviewTabSnapshots';
import VirtualMachinesOverviewTabUtilization from './components/VirtualMachinesOverviewTabUtilization/VirtualMachinesOverviewTabUtilization';
import useVMAlerts from './utils/hook/useVMAlerts';

const VirtualMachinesOverviewTab: FC<NavPageComponentProps> = ({
  instanceTypeExpandedSpec,
  obj: vm,
}) => {
  const vmAlerts = useVMAlerts(vm);
  const flatAlerts = useMemo(
    () => [...(vmAlerts.critical ?? []), ...(vmAlerts.warning ?? []), ...(vmAlerts.info ?? [])],
    [vmAlerts],
  );
  const { error, loaded, pod, vmi } = useVMIAndPodForVM(
    getName(vm),
    getNamespace(vm),
    getCluster(vm),
  );
  const [guestAgentData, guestAgentDataLoaded, guestAgentDataLoadError] = useGuestOS(vmi);

  const isLoading = (!loaded && !error) || !guestAgentDataLoaded;

  const pageSectionRef = useRef<HTMLDivElement>(null);
  const pageSectionWidth = useContainerWidth(pageSectionRef);
  const isSmallPage = pageSectionWidth < 880;

  return (
    <div ref={pageSectionRef}>
      <PageSection>
        <Grid hasGutter>
          <GridItem span={isSmallPage ? 12 : 8}>
            <Grid hasGutter>
              <GridItem>
                <VirtualMachinesOverviewTabDetails
                  alerts={flatAlerts}
                  guestAgentData={guestAgentData}
                  instanceTypeExpandedSpec={instanceTypeExpandedSpec}
                  isLoading={isLoading}
                  vm={vm}
                  vmi={vmi}
                />
              </GridItem>
              <GridItem>
                <VirtualMachinesOverviewTabUtilization
                  error={error}
                  loaded={loaded}
                  vm={vm}
                  vmi={vmi}
                />
              </GridItem>
            </Grid>
          </GridItem>
          <GridItem span={isSmallPage ? 12 : 4}>
            <Grid hasGutter>
              <GridItem>
                <AlertsCard sortedAlerts={vmAlerts} />
              </GridItem>
              <GridItem>
                <VirtualMachinesOverviewTabGeneral pod={pod} vm={vm} vmi={vmi} />
              </GridItem>
              <GridItem>
                <VirtualMachinesOverviewTabSnapshots vm={vm} />
              </GridItem>
              <GridItem>
                <VirtualMachinesOverviewTabNetworkInterfaces vm={vm} vmi={vmi} />
              </GridItem>
              <GridItem>
                <VirtualMachinesOverviewTabDisks vm={vm} vmi={vmi} />
              </GridItem>
            </Grid>
          </GridItem>
          <VirtualMachinesOverviewTabHardwareDevices vm={vm} />
          <VirtualMachinesOverviewTabFilesystem
            guestAgentData={guestAgentData}
            guestAgentDataLoaded={guestAgentDataLoaded}
            guestAgentDataLoadError={guestAgentDataLoadError}
            vm={vm}
            vmi={vmi}
          />
          <VirtualMachinesOverviewTabService vm={vm} />
          <VirtualMachinesOverviewTabActiveUser
            guestAgentData={guestAgentData}
            guestAgentDataLoaded={guestAgentDataLoaded}
            guestAgentDataLoadError={guestAgentDataLoadError}
            vm={vm}
            vmi={vmi}
          />
        </Grid>
      </PageSection>
    </div>
  );
};

export default VirtualMachinesOverviewTab;
