import { type FC, useCallback, useState } from 'react';
import produce from 'immer';

import ConfirmActionMessage from '@kubevirt-utils/components/ConfirmActionMessage/ConfirmActionMessage';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import KebabToggle from '@kubevirt-utils/components/toggles/KebabToggle';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { updateTemplate } from '@kubevirt-utils/resources/template/utils/helpers';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';
import { type NetworkPresentation } from '@kubevirt-utils/resources/vm/utils/network/constants';
import { getConfigInterfaceStateFromVM } from '@kubevirt-utils/resources/vm/utils/network/selectors';
import { NetworkInterfaceState } from '@kubevirt-utils/resources/vm/utils/network/types';
import { getContentScrollableElement } from '@kubevirt-utils/utils/utils';
import { ButtonVariant, Dropdown, DropdownItem, DropdownList } from '@patternfly/react-core';

import useEditTemplateAccessReview from '../../../../hooks/useIsTemplateEditable';
import { setTemplateNetworkInterfaceState } from '../../utils';
import TemplatesEditNetworkInterfaceModal from '../modal/TemplatesEditNetworkInterfaceModal';

type NetworkInterfaceActionsProps = {
  nicName: string;
  nicPresentation: NetworkPresentation;
  template: Template;
};

const NetworkInterfaceActions: FC<NetworkInterfaceActionsProps> = ({
  nicName,
  nicPresentation,
  template,
}) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();
  const { isTemplateEditable } = useEditTemplateAccessReview(template);

  const templateVM = getTemplateVirtualMachineObject(template);
  const interfaceState = getConfigInterfaceStateFromVM(templateVM, nicName);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const label = t('Delete NIC?');
  const editBtnText = t('Edit');
  const submitBtnText = t('Delete');

  const onEditModalOpen = (): void => {
    createModal(({ isOpen, onClose }) => (
      <TemplatesEditNetworkInterfaceModal
        isOpen={isOpen}
        nicPresentation={nicPresentation}
        onClose={onClose}
        template={template}
      />
    ));
  };

  const onDelete = useCallback(() => {
    const updatedTemplate = produce(template, (draftTemplate) => {
      const vm = getTemplateVirtualMachineObject(draftTemplate);
      vm.spec.template.spec.networks = vm.spec.template.spec.networks.filter(
        ({ name }) => name !== nicName,
      );
      vm.spec.template.spec.domain.devices.interfaces =
        vm.spec.template.spec.domain.devices.interfaces.filter(({ name }) => name !== nicName);
    });

    return updateTemplate(updatedTemplate);
  }, [nicName, template]);

  const onDeleteModalToggle = (): void => {
    createModal(({ isOpen, onClose }) => (
      <TabModal<Template>
        headerText={label}
        isOpen={isOpen}
        obj={template}
        onClose={onClose}
        onSubmit={onDelete}
        submitBtnText={submitBtnText}
        submitBtnVariant={ButtonVariant.danger}
      >
        <ConfirmActionMessage
          obj={{ metadata: { name: nicName, namespace: template?.metadata?.namespace } }}
        />
      </TabModal>
    ));
  };

  const onToggle = (): void => setIsDropdownOpen((prevIsOpen) => !prevIsOpen);

  return (
    <Dropdown
      isOpen={isDropdownOpen}
      onOpenChange={setIsDropdownOpen}
      onSelect={() => setIsDropdownOpen(false)}
      popperProps={{ appendTo: getContentScrollableElement, position: 'right' }}
      toggle={KebabToggle({
        id: `nic-actions-${nicName}`,
        isDisabled: !isTemplateEditable,
        isExpanded: isDropdownOpen,
        onClick: onToggle,
      })}
    >
      <DropdownList>
        {interfaceState === NetworkInterfaceState.DOWN && (
          <DropdownItem
            key="network-interface-state-up"
            onClick={() =>
              setTemplateNetworkInterfaceState(template, nicName, NetworkInterfaceState.UP)
            }
          >
            {t('Set link up')}
          </DropdownItem>
        )}
        {interfaceState === NetworkInterfaceState.UP && (
          <DropdownItem
            key="network-interface-state-down"
            onClick={() =>
              setTemplateNetworkInterfaceState(template, nicName, NetworkInterfaceState.DOWN)
            }
          >
            {t('Set link down')}
          </DropdownItem>
        )}
        <DropdownItem key="network-interface-edit" onClick={onEditModalOpen}>
          {editBtnText}
        </DropdownItem>
        <DropdownItem key="network-interface-delete" onClick={onDeleteModalToggle}>
          {submitBtnText}
        </DropdownItem>
      </DropdownList>
    </Dropdown>
  );
};

export default NetworkInterfaceActions;
