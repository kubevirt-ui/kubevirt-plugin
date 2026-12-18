import type { FC } from 'react';
import { useCallback } from 'react';

import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import EvictionStrategyModal from '@kubevirt-utils/components/EvictionStrategy/EvictionStrategyModal';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template';
import useTemplateVMSubmit from '@kubevirt-utils/resources/template/hooks/useTemplateVMSubmit';
import { getEvictionStrategy } from '@kubevirt-utils/resources/vm';

import type { TemplateSchedulingGridDetailsProps } from '../types';

const EvictionStrategy: FC<TemplateSchedulingGridDetailsProps> = ({
  editable,
  onSubmit,
  template,
}) => {
  const { createModal } = useModal();
  const { t } = useKubevirtTranslation();

  const vm = getTemplateVirtualMachineObject(template);
  const evictionStrategy = getEvictionStrategy(vm);
  const onSubmitVM = useTemplateVMSubmit(template, onSubmit);

  const onEditClick = useCallback(
    () =>
      createModal?.(({ isOpen, onClose }) => (
        <EvictionStrategyModal
          initialEvictionStrategy={evictionStrategy}
          isOpen={isOpen}
          onClose={onClose}
          onSubmit={onSubmitVM}
          vm={vm}
        />
      )),
    [createModal, evictionStrategy, onSubmitVM, vm],
  );

  return (
    <DescriptionItem
      descriptionData={evictionStrategy ?? t('No eviction strategy')}
      descriptionHeader={t('Eviction strategy')}
      isEdit={editable}
      onEditClick={onEditClick}
    />
  );
};

export default EvictionStrategy;
