import { type FC } from 'react';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  getOperatingSystem,
  getOperatingSystemName,
} from '@kubevirt-utils/resources/vm/utils/operation-system/operationSystem';
import { useGuestOS } from '@kubevirt-utils/resources/vmi/hooks/useGuestOS';
import { getOSNameFromGuestAgent } from '@kubevirt-utils/resources/vmi/utils/guest-agent';

type VMOperatingSystemDetailsItemProps = {
  vm: V1VirtualMachine;
  vmi: V1VirtualMachineInstance;
};

const VMOperatingSystemDetailsItem: FC<VMOperatingSystemDetailsItemProps> = ({ vm, vmi }) => {
  const { t } = useKubevirtTranslation();

  const osName = getOperatingSystemName(vm) ?? getOperatingSystem(vm);
  const [guestAgentInfo] = useGuestOS(vmi);
  const operatingSystem = getOSNameFromGuestAgent(guestAgentInfo);

  return (
    <DescriptionItem
      className="topology-vm-details-panel__item"
      descriptionData={operatingSystem || osName}
      descriptionHeader={<span id="operating-system">{t('Operating system')}</span>}
    />
  );
};

export default VMOperatingSystemDetailsItem;
