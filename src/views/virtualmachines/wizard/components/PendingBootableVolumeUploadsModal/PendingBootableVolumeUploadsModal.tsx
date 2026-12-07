import { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Modal, ModalBody, ModalHeader, ModalVariant } from '@patternfly/react-core';

import { default as PendingBootableVolumeUploadsBody } from './components/Body';
import { default as PendingBootableVolumeUploadsFooter } from './components/Footer';
import { useBootableVolumeUploadEntries } from './hooks/useBootableVolumeUploadEntries';
import { usePendingUploadsCancellation } from './hooks/usePendingUploadsCancellation';
import { type PendingBootableVolumeUploadsModalProps } from './types';

const PendingBootableVolumeUploadsModal: FC<PendingBootableVolumeUploadsModalProps> = (props) => {
  const { isOpen, onCancelUploads, onContinue, onKeepUploads, uploadKeys } = props;
  const { t } = useKubevirtTranslation();
  const { pendingUploadCount, uploads } = useBootableVolumeUploadEntries(uploadKeys);
  const { cancelUploads, displayedPendingUploadCount, isCanceling } = usePendingUploadsCancellation(
    {
      onCancelComplete: onContinue,
      onCancelUploads,
      pendingUploadCount,
    },
  );

  return (
    <Modal isOpen={isOpen} variant={ModalVariant.small}>
      <ModalHeader title={t('Bootable volume uploads')} titleIconVariant="warning" />
      <ModalBody>
        <PendingBootableVolumeUploadsBody
          hasPendingUploads={pendingUploadCount > 0}
          isWizardExit={false}
          uploads={uploads}
        />
      </ModalBody>
      <PendingBootableVolumeUploadsFooter
        isCanceling={isCanceling}
        isWizardExit={false}
        onCancelUploads={() => void cancelUploads()}
        onContinue={onContinue}
        onExit={onContinue}
        onKeepUploads={onKeepUploads}
        pendingUploadCount={displayedPendingUploadCount}
      />
    </Modal>
  );
};

export default PendingBootableVolumeUploadsModal;
