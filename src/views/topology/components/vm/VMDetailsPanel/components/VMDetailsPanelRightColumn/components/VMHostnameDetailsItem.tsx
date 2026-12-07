import type { FC } from 'react';

import type {
  V1VirtualMachine,
  V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import HostnameModal from '@kubevirt-utils/components/HostnameModal/HostnameModal';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { getHostname } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { updatedHostname } from '@virtualmachines/details/tabs/configuration/details/utils/vmUpdateUtils';

import '../../../TopologyVMDetailsPanel.scss';

type VMHostnameDetailsItemProps = {
  vm: V1VirtualMachine;
  vmi: V1VirtualMachineInstance;
};

const VMHostnameDetailsItem: FC<VMHostnameDetailsItemProps> = ({ vm, vmi }) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();

  const vmName = getName(vm);
  const hostname = getHostname(vm);
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- empty string must fall back
  const displayHostname = hostname || vmName;

  return (
    <DescriptionItem
      className="topology-vm-details-panel__item"
      data-test={`${vmName}-hostname`}
      descriptionData={displayHostname}
      descriptionHeader={t('Hostname')}
      isEdit
      onEditClick={() =>
        createModal(({ isOpen, onClose }) => (
          <HostnameModal
            isOpen={isOpen}
            onClose={onClose}
            onSubmit={updatedHostname}
            vm={vm}
            vmi={vmi}
          />
        ))
      }
    />
  );
};

export default VMHostnameDetailsItem;
