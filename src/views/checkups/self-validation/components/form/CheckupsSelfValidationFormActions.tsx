import type { FC } from 'react';
import { useNavigate } from 'react-router';

import ErrorAlert from '@kubevirt-utils/components/ErrorAlert/ErrorAlert';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { ActionGroup, Button, ButtonVariant } from '@patternfly/react-core';

import HeavyLoadCheckupConfirmationModal from './HeavyLoadCheckupConfirmationModal';
import RunButtonWithTooltip from './RunButtonWithTooltip';
import { type CheckupsSelfValidationFormActionsProps } from './types';
import useCheckupsSelfValidationFormSubmit from './useCheckupsSelfValidationFormSubmit';

const CheckupsSelfValidationFormActions: FC<CheckupsSelfValidationFormActionsProps> = (props) => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();
  const { createModal } = useModal();
  const {
    error,
    eulaPendingConfirmation,
    executeRun,
    isSubmitDisabled,
    isSubmitting,
    selfValidationActionState,
    showRunningCheckupTooltip,
    showTooltip,
  } = useCheckupsSelfValidationFormSubmit(props);

  const handleOpenConfirmation = (): void => {
    if (isSubmitDisabled || isSubmitting) {
      return;
    }

    createModal(({ isOpen, onClose }) => (
      <HeavyLoadCheckupConfirmationModal
        isOpen={isOpen}
        onClose={onClose}
        onConfirm={() => {
          onClose();
          void executeRun();
        }}
      />
    ));
  };

  return (
    <>
      {error && <ErrorAlert error={{ message: error }} />}
      <ActionGroup>
        <RunButtonWithTooltip
          configMapInfo={selfValidationActionState?.configMapInfo}
          eulaPendingConfirmation={eulaPendingConfirmation}
          isSubmitDisabled={isSubmitDisabled}
          isSubmitting={isSubmitting}
          onClick={handleOpenConfirmation}
          showRunningCheckupTooltip={showRunningCheckupTooltip}
          showTooltip={showTooltip}
        />
        <Button onClick={() => navigate(-1)} variant={ButtonVariant.secondary}>
          {t('Cancel')}
        </Button>
      </ActionGroup>
    </>
  );
};

export default CheckupsSelfValidationFormActions;
