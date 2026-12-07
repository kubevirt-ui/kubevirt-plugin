import { type FC } from 'react';

import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import { getBootloaderTitleFromVM } from '@kubevirt-utils/components/FirmwareBootloaderModal/utils/utils';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { updateTemplate } from '@kubevirt-utils/resources/template/utils/helpers';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';

import TemplateBootloaderModal from './TemplateBootloaderModal';

type BootMethodProps = {
  editable: boolean;
  template: Template;
};

const BootMethod: FC<BootMethodProps> = ({ editable, template }) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();

  const firmwareBootloaderTitle = getBootloaderTitleFromVM(
    getTemplateVirtualMachineObject(template),
    t,
  );
  const onEditClick = (): void =>
    createModal(({ isOpen, onClose }) => (
      <TemplateBootloaderModal
        isOpen={isOpen}
        onClose={onClose}
        onSubmit={updateTemplate}
        template={template}
      />
    ));

  return (
    <DescriptionItem
      descriptionData={firmwareBootloaderTitle}
      descriptionHeader={t('Boot mode')}
      isEdit={editable}
      onEditClick={onEditClick}
    />
  );
};

export default BootMethod;
