import { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Button, ModalFooter } from '@patternfly/react-core';

import { getUploadActionLabels } from '../utils/getUploadActionLabels';

type FooterProps = {
  continueButtonText?: string;
  isCanceling: boolean;
  isWizardExit: boolean;
  onCancelUploads: () => void;
  onContinue: () => void;
  onExit: () => void;
  onKeepUploads: () => void;
  pendingUploadCount: number;
};

const Footer: FC<FooterProps> = ({
  continueButtonText,
  isCanceling,
  isWizardExit,
  onCancelUploads,
  onContinue,
  onExit,
  onKeepUploads,
  pendingUploadCount,
}) => {
  const { t } = useKubevirtTranslation();

  if (pendingUploadCount === 0 && !isCanceling) {
    return (
      <ModalFooter>
        <Button onClick={isWizardExit ? onExit : onContinue} variant="primary">
          {isWizardExit ? t('Exit without saving') : t('Continue')}
        </Button>
        {isWizardExit && (
          <Button onClick={onContinue} variant="link">
            {continueButtonText ?? t('Continue creating')}
          </Button>
        )}
      </ModalFooter>
    );
  }

  const { cancelLabel, keepLabel } = getUploadActionLabels(t, isWizardExit, pendingUploadCount);

  return (
    <ModalFooter>
      <Button
        isDisabled={isCanceling}
        isLoading={isCanceling}
        onClick={onCancelUploads}
        variant="danger"
      >
        {cancelLabel}
      </Button>
      <Button isDisabled={isCanceling} onClick={onKeepUploads} variant="secondary">
        {keepLabel}
      </Button>
      {isWizardExit && (
        <Button isDisabled={isCanceling} onClick={onContinue} variant="link">
          {continueButtonText ?? t('Continue creating')}
        </Button>
      )}
    </ModalFooter>
  );
};

export default Footer;
