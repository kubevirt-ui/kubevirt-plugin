import type { FC } from 'react';
import { useCallback } from 'react';

import type {
  V1VirtualMachine,
  V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import AffinityModal from '@kubevirt-utils/components/AffinityModal/AffinityModal';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import NodeSelectorDetailItem from '@kubevirt-utils/components/NodeSelectorDetailItem/NodeSelectorDetailItem';
import NodeSelectorModal from '@kubevirt-utils/components/NodeSelectorModal/NodeSelectorModal';
import SearchItem from '@kubevirt-utils/components/SearchItem/SearchItem';
import Tolerations from '@kubevirt-utils/components/Tolerations/Tolerations';
import TolerationsModal from '@kubevirt-utils/components/TolerationsModal/TolerationsModal';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { updateVM } from '@kubevirt-utils/resources/vm/utils/update';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import { DescriptionList, GridItem } from '@patternfly/react-core';
import Descheduler from '@virtualmachines/details/tabs/configuration/scheduling/components/Descheduler';
import DeschedulerPopover from '@virtualmachines/details/tabs/configuration/scheduling/components/DeschedulerPopover';

import Affinity from './Affinity';

type SchedulingSectionLeftGridProps = {
  canUpdateVM: boolean;
  onUpdateVM?: (updatedVM: V1VirtualMachine) => Promise<V1VirtualMachine>;
  vm: V1VirtualMachine;
  vmi?: V1VirtualMachineInstance;
};

const SchedulingSectionLeftGrid: FC<SchedulingSectionLeftGridProps> = ({
  canUpdateVM,
  onUpdateVM,
  vm,
  vmi,
}) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();

  const onSubmit = useCallback(
    (updatedVM: V1VirtualMachine) => (onUpdateVM ? onUpdateVM(updatedVM) : updateVM(updatedVM)),
    [onUpdateVM],
  );

  return (
    <GridItem span={5}>
      <DescriptionList>
        <DescriptionItem
          descriptionData={
            <NodeSelectorDetailItem nodeSelector={vm?.spec?.template?.spec?.nodeSelector} />
          }
          descriptionHeader={<SearchItem id="node-selector">{t('Node selector')}</SearchItem>}
          isEdit={canUpdateVM}
          onEditClick={() =>
            createModal?.(({ isOpen, onClose }) => (
              <NodeSelectorModal isOpen={isOpen} onClose={onClose} onSubmit={onSubmit} vm={vm} />
            ))
          }
        />
        <DescriptionItem
          descriptionData={<Tolerations vm={vm} />}
          descriptionHeader={<SearchItem id="tolerations">{t('Tolerations')}</SearchItem>}
          isEdit={canUpdateVM}
          onEditClick={() =>
            createModal?.(({ isOpen, onClose }) => (
              <TolerationsModal
                isOpen={isOpen}
                onClose={onClose}
                onSubmit={onSubmit}
                showPendingChangesAlert={!!vmi}
                vm={vm}
              />
            ))
          }
        />
        <DescriptionItem
          descriptionData={<Affinity vm={vm} />}
          descriptionHeader={<SearchItem id="affinity">{t('Affinity rules')}</SearchItem>}
          isEdit={canUpdateVM}
          onEditClick={() =>
            createModal(({ isOpen, onClose }) => (
              <AffinityModal isOpen={isOpen} onClose={onClose} onSubmit={onSubmit} vm={vm} />
            ))
          }
        />
        <DescriptionItem
          bodyContent={<DeschedulerPopover />}
          data-test="descheduler"
          descriptionData={<Descheduler isDisabled={!canUpdateVM} vm={vm} />}
          descriptionHeader={<SearchItem id="descheduler">{t('Descheduler')}</SearchItem>}
          isPopover
          olsObj={vm}
          promptType={OLSPromptType.DESCHEDULER}
        />
      </DescriptionList>
    </GridItem>
  );
};

export default SchedulingSectionLeftGrid;
