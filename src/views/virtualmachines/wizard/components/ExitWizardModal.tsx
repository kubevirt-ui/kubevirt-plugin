import { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalVariant,
  Stack,
  StackItem,
} from '@patternfly/react-core';

import { default as PendingBootableVolumeUploadsBody } from './PendingBootableVolumeUploadsModal/components/Body';
import { default as PendingBootableVolumeUploadsFooter } from './PendingBootableVolumeUploadsModal/components/Footer';
import { useBootableVolumeUploadEntries } from './PendingBootableVolumeUploadsModal/hooks/useBootableVolumeUploadEntries';
import { usePendingUploadsCancellation } from './PendingBootableVolumeUploadsModal/hooks/usePendingUploadsCancellation';
import { type PendingBootableVolumeUploadsConfig } from './PendingBootableVolumeUploadsModal/types';

type ExitWizardModalProps = {
  className?: string;
  continueButtonText?: string;
  isOpen: boolean;
  onClose: () => void;
  onExit: () => void;
  pendingBootableVolumeUploads?: PendingBootableVolumeUploadsConfig;
  title?: string;
};

const NO_UPLOAD_KEYS: string[] = [];
const noopCancelUploads = (): Promise<void> => Promise.resolve();

const ExitWizardModal: FC<ExitWizardModalProps> = ({
  className,
  continueButtonText,
  isOpen,
  onClose,
  onExit,
  pendingBootableVolumeUploads,
  title,
}) => {
  const { t } = useKubevirtTranslation();

  const { pendingUploadCount, uploads } = useBootableVolumeUploadEntries(
    pendingBootableVolumeUploads?.uploadKeys ?? NO_UPLOAD_KEYS,
  );

  const { cancelUploads, displayedPendingUploadCount, isCanceling } = usePendingUploadsCancellation(
    {
      onCancelComplete: onExit,
      onCancelUploads: pendingBootableVolumeUploads?.onCancelUploads ?? noopCancelUploads,
      pendingUploadCount,
    },
  );

  const showPendingUploadActions =
    Boolean(pendingBootableVolumeUploads) && (pendingUploadCount > 0 || isCanceling);

  return (
    <Modal
      className={className}
      data-test="exit-wizard-modal"
      isOpen={isOpen}
      onClose={isCanceling ? undefined : onClose}
      variant={ModalVariant.small}
    >
      <ModalHeader title={title ?? t('Exit VirtualMachine creation?')} titleIconVariant="warning" />
      <ModalBody>
        <Stack hasGutter>
          <StackItem>
            {t("If you leave now, any information you've entered won't be saved.")}
          </StackItem>
          {pendingBootableVolumeUploads && (
            <StackItem>
              <PendingBootableVolumeUploadsBody
                hasPendingUploads={pendingUploadCount > 0}
                isWizardExit
                uploads={uploads}
              />
            </StackItem>
          )}
        </Stack>
      </ModalBody>

      {pendingBootableVolumeUploads && showPendingUploadActions ? (
        <PendingBootableVolumeUploadsFooter
          continueButtonText={continueButtonText}
          isCanceling={isCanceling}
          isWizardExit
          onCancelUploads={() => void cancelUploads()}
          onContinue={onClose}
          onExit={onExit}
          onKeepUploads={pendingBootableVolumeUploads.onKeepUploads}
          pendingUploadCount={displayedPendingUploadCount}
        />
      ) : (
        <ModalFooter>
          <Button data-test="exit-wizard-exit-without-saving" onClick={onExit} variant="primary">
            {t('Exit without saving')}
          </Button>
          <Button data-test="exit-wizard-continue-creating" onClick={onClose} variant="link">
            {continueButtonText ?? t('Continue creating')}
          </Button>
        </ModalFooter>
      )}
    </Modal>
  );
};

export default ExitWizardModal;
