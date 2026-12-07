import type { FC } from 'react';

import { VirtualMachineInstanceModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import type {
  V1VirtualMachine,
  V1VirtualMachineInstance,
  V1VirtualMachineInstanceGuestAgentInfo,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import DescriptionItemAnnotations from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemAnnotations';
import DescriptionItemCreatedAt from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemCreatedAt';
import DescriptionItemDescription from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemDescription';
import DescriptionItemLabels from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemLabels';
import DescriptionItemName from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemName';
import DescriptionItemNamespace from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemNamespace';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import OwnerDetailsItem from '@kubevirt-utils/components/OwnerDetailsItem/OwnerDetailsItem';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import { getMachineType } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import { DescriptionList } from '@patternfly/react-core';

import CPUMemory from './CPUMemory/CPUMemory';
import OperatingSystem from './OperatingSystem/OperatingSystem';

type VMIDetailsLeftGridProps = {
  guestAgentData: V1VirtualMachineInstanceGuestAgentInfo;
  loadedGuestAgent: boolean;
  vm: V1VirtualMachine;
  vmi: V1VirtualMachineInstance;
};

const VMIDetailsLeftGrid: FC<VMIDetailsLeftGridProps> = ({
  guestAgentData,
  loadedGuestAgent,
  vm,
  vmi,
}) => {
  const { t } = useKubevirtTranslation();

  return (
    <DescriptionList>
      <DescriptionItemName model={VirtualMachineInstanceModel} resource={vmi} />
      <DescriptionItemNamespace model={VirtualMachineInstanceModel} resource={vmi} />
      <DescriptionItemLabels
        enableAutoAppliedLabels
        model={VirtualMachineInstanceModel}
        resource={vmi}
      />
      <DescriptionItemAnnotations model={VirtualMachineInstanceModel} resource={vmi} />
      <DescriptionItemDescription model={VirtualMachineInstanceModel} resource={vmi} />
      <OperatingSystem
        guestAgentData={guestAgentData}
        loadedGuestAgent={loadedGuestAgent}
        vmi={vmi}
      />
      <CPUMemory vmi={vmi} />
      <DescriptionItem
        bodyContent={t('The QEMU machine type.')}
        descriptionData={getMachineType(vm) ?? NO_DATA_DASH}
        descriptionHeader={t('Machine type')}
        isPopover
        olsObj={vmi}
        promptType={OLSPromptType.MACHINE_TYPE}
      />
      <DescriptionItemCreatedAt model={VirtualMachineInstanceModel} resource={vmi} />
      <OwnerDetailsItem obj={vmi} />
    </DescriptionList>
  );
};

export default VMIDetailsLeftGrid;
