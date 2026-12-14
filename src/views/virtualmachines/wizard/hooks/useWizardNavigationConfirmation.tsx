import { useCallback } from 'react';
import { useWatch } from 'react-hook-form';

import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useInFlightToastStore } from '@kubevirt-utils/hooks/useInFlightToast/inFlightToastStore';
import { isEmpty } from '@kubevirt-utils/utils/utils';

import ExitWizardModal from '../components/ExitWizardModal';
import PendingBootableVolumeUploadsModal from '../components/PendingBootableVolumeUploadsModal/PendingBootableVolumeUploadsModal';
import { useVMWizardForm } from '../form/VMWizardFormProvider';
import {
  cancelWizardUploadKeys,
  getWizardBootableVolumeUploadKeys,
  selectWizardBootableVolumeUploadKeys,
  untrackWizardUploadKeys,
} from '../utils/pendingUploads';

type WizardNavigationConfirmation = {
  confirmWizardCompletion: (onComplete: () => void) => void;
  hasActiveBootableVolumeUploads: boolean;
  openWizardExitConfirmation: (onContinueCreating: () => void, onExit: () => void) => boolean;
};

const useWizardNavigationConfirmation = (): WizardNavigationConfirmation => {
  const { createModal } = useModal();
  const { control, getValues, setValue } = useVMWizardForm();

  const pendingUploadKeys = useWatch({
    control,
    name: 'customization.pendingUploadKeys',
  });

  const selectHasActiveBootableVolumeUploads = useCallback(
    (state: ReturnType<typeof useInFlightToastStore.getState>): boolean =>
      !isEmpty(
        selectWizardBootableVolumeUploadKeys(pendingUploadKeys, state.uploads.data).activeKeys,
      ),
    [pendingUploadKeys],
  );

  const hasActiveBootableVolumeUploads = useInFlightToastStore(
    selectHasActiveBootableVolumeUploads,
  );

  const confirmWizardCompletion = useCallback(
    (onComplete: () => void): void => {
      const { activeKeys, trackedKeys } = getWizardBootableVolumeUploadKeys(getValues);

      if (!isEmpty(activeKeys) && createModal) {
        createModal(({ isOpen, onClose }) => {
          const complete = (): void => {
            untrackWizardUploadKeys(getValues, setValue, trackedKeys);
            onClose();
            onComplete();
          };

          return (
            <PendingBootableVolumeUploadsModal
              isOpen={isOpen}
              onCancelUploads={() => cancelWizardUploadKeys(activeKeys)}
              onContinue={complete}
              onKeepUploads={complete}
              uploadKeys={activeKeys}
            />
          );
        });

        return;
      }

      // If no decision is needed (or a modal cannot be opened), keep any uploads running.
      untrackWizardUploadKeys(getValues, setValue, trackedKeys);
      onComplete();
    },
    [createModal, getValues, setValue],
  );

  const openWizardExitConfirmation = useCallback(
    (onContinueCreating: () => void, onExit: () => void): boolean => {
      if (!createModal) {
        return false;
      }

      const { activeKeys, trackedKeys } = getWizardBootableVolumeUploadKeys(getValues);

      createModal(({ isOpen, onClose }) => {
        const continueCreating = (): void => {
          onClose();
          onContinueCreating();
        };

        const exit = (): void => {
          untrackWizardUploadKeys(getValues, setValue, trackedKeys);
          onClose();
          onExit();
        };

        const cancelUploads = (): Promise<void> => cancelWizardUploadKeys(activeKeys);

        return (
          <ExitWizardModal
            isOpen={isOpen}
            onClose={continueCreating}
            onExit={exit}
            pendingBootableVolumeUploads={
              isEmpty(activeKeys)
                ? undefined
                : {
                    onCancelUploads: cancelUploads,
                    onKeepUploads: exit,
                    uploadKeys: activeKeys,
                  }
            }
          />
        );
      });

      return true;
    },
    [createModal, getValues, setValue],
  );

  return {
    confirmWizardCompletion,
    hasActiveBootableVolumeUploads,
    openWizardExitConfirmation,
  };
};

export default useWizardNavigationConfirmation;
