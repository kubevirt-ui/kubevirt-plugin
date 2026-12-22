import { type FC } from 'react';

import AddBootableVolumeWizard from '@kubevirt-utils/components/AddBootableVolumeWizard/AddBootableVolumeWizard';
import { runningTourSignal } from '@kubevirt-utils/components/GuidedTour/utils/guidedTourSignals';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import { Button, ButtonVariant, Tooltip } from '@patternfly/react-core';
import { useSignals } from '@preact/signals-react/runtime';
import { getCreateBootSourcesPermissionDeniedMessage } from '@virtualmachines/wizard/components/BootableVolumeList/utils/utils';

import useAddBootableVolume from '../hooks/useAddBootableVolume';

type AddBootableVolumeButtonProps = {
  loadError: Error;
};

const AddBootableVolumeButton: FC<AddBootableVolumeButtonProps> = ({ loadError }) => {
  const { t } = useKubevirtTranslation();
  useSignals();
  const { createModal } = useModal();
  const {
    canCreate,
    cluster,
    lockedPreference,
    namespace,
    onCreateVolume,
    onDeleteVolume,
    onUploadStart,
  } = useAddBootableVolume();

  const isDisabled = !(runningTourSignal.value || (isEmpty(loadError) && canCreate));

  const openAddBootableVolumeWizard = (): void => {
    if (isDisabled) {
      return;
    }

    createModal(({ onClose }) => (
      <AddBootableVolumeWizard
        initialValues={{ cluster, lockedPreference, namespace }}
        onClose={onClose}
        onCreateVolume={onCreateVolume}
        onDeleteVolume={onDeleteVolume}
        onUploadStart={onUploadStart}
      />
    ));
  };

  const addVolumeButton = (
    <Button
      id="create-step-add-volume"
      isAriaDisabled={isDisabled}
      onClick={openAddBootableVolumeWizard}
      variant={ButtonVariant.secondary}
    >
      {t('Add volume')}
    </Button>
  );

  if (!isDisabled) {
    return addVolumeButton;
  }

  return (
    <Tooltip
      content={
        loadError
          ? t('Could not load data required to add a volume')
          : getCreateBootSourcesPermissionDeniedMessage(t)
      }
      trigger="mouseenter focus"
    >
      {addVolumeButton}
    </Tooltip>
  );
};

export default AddBootableVolumeButton;
