import type { FC } from 'react';

import type {
  V1VirtualMachine,
  V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getVMStatus } from '@kubevirt-utils/resources/shared/vmAndDataSources';
import { Split, SplitItem } from '@patternfly/react-core';
import VirtualMachineMigrationPercentage from '@virtualmachines/details/tabs/overview/components/VirtualMachinesOverviewTabDetails/components/VirtualMachineMigrationPercentage';
import StatusPopover from '@virtualmachines/details/tabs/overview/components/VirtualMachinesOverviewTabDetails/components/VirtualMachineStatusWithPopover/VirtualMachineStatusWithPopover';
import VMNotMigratableLabel from '@virtualmachines/list/components/VMNotMigratableLabel/VMNotMigratableLabel';
import { printableVMStatus } from '@virtualmachines/utils/virtualMachineStatuses';

import '../../../TopologyVMDetailsPanel.scss';

type VMStatusDetailsItemProps = {
  vm: V1VirtualMachine;
  vmi: V1VirtualMachineInstance;
};

const VMStatusDetailsItem: FC<VMStatusDetailsItemProps> = ({ vm, vmi }) => {
  const { t } = useKubevirtTranslation();

  const vmPrintableStatus = getVMStatus(vm);

  return (
    <DescriptionItem
      className="topology-vm-details-panel__item"
      data-test="virtual-machine-overview-details-status"
      descriptionData={
        <Split hasGutter isWrappable>
          <SplitItem>
            <StatusPopover vm={vm} vmi={vmi} />
            {vmPrintableStatus === printableVMStatus.Migrating && (
              <VirtualMachineMigrationPercentage vm={vm} />
            )}
          </SplitItem>
          <VMNotMigratableLabel vm={vm} />
        </Split>
      }
      descriptionHeader={t('Status')}
    />
  );
};

export default VMStatusDetailsItem;
