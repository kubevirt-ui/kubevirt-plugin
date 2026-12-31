import { type FC } from 'react';

import EditButton from '@kubevirt-utils/components/EditButton/EditButton';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { type HyperConverged } from '@kubevirt-utils/hooks/useHyperConvergeConfiguration';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { type CalculationMethod } from '@kubevirt-utils/resources/quotas/types';
import { ButtonVariant, Tooltip, TooltipPosition } from '@patternfly/react-core';

import { type CalculationMethodContentMapper } from '../types';

import EditCalculationMethodModal from './EditCalculationMethodModal';

import '@kubevirt-utils/styles/tooltip.scss';
import './EditCalculationMethodButton.scss';

type EditCalculationMethodButtonProps = {
  calculationMethodContentMapper: CalculationMethodContentMapper;
  hyperConverge: HyperConverged;
  selectedCalculationMethod: CalculationMethod;
};

const EditCalculationMethodButton: FC<EditCalculationMethodButtonProps> = ({
  calculationMethodContentMapper,
  hyperConverge,
  selectedCalculationMethod,
}) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();

  const selectedLabel = calculationMethodContentMapper[selectedCalculationMethod]?.label;

  const onClick = (): void => {
    createModal?.(({ isOpen, onClose }) => (
      <EditCalculationMethodModal
        calculationMethodContentMapper={calculationMethodContentMapper}
        hyperConverge={hyperConverge}
        initiallySelectedMethod={selectedCalculationMethod}
        isOpen={isOpen}
        onClose={onClose}
      />
    ));
  };

  return (
    <Tooltip
      className="rich-tooltip edit-calculation-method-button-tooltip"
      content={t('Edit quota calculation method')}
      position={TooltipPosition.right}
    >
      <span>
        <EditButton onClick={onClick} variant={ButtonVariant.link}>
          {selectedLabel}
        </EditButton>
      </span>
    </Tooltip>
  );
};

export default EditCalculationMethodButton;
