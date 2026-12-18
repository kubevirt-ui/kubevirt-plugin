import { type FC } from 'react';
import { Trans } from 'react-i18next';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { ejectISOFromCDROM } from '@kubevirt-utils/components/DiskModal/utils/diskOperations';
import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { ButtonVariant } from '@patternfly/react-core';

import { updateDisks } from '../../../details/utils/vmDiskUtils';

type EjectCDROMModalProps = {
  cdromName: string;
  getCurrentVM?: () => null | undefined | V1VirtualMachine;

  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (updatedVM: V1VirtualMachine) => Promise<V1VirtualMachine>;
  source: string | undefined;
  vm: V1VirtualMachine;
};

const EjectCDROMModal: FC<EjectCDROMModalProps> = ({
  cdromName,
  getCurrentVM,
  isOpen,
  onClose,
  onSubmit,
  source,
  vm,
}) => {
  const { t } = useKubevirtTranslation();

  const handleEject = async (): Promise<V1VirtualMachine> => {
    const currentVM = getCurrentVM?.() ?? vm;
    const updatedVM = ejectISOFromCDROM(currentVM, cdromName);

    if (onSubmit) {
      return onSubmit(updatedVM);
    }
    return updateDisks(updatedVM);
  };

  return (
    <TabModal<V1VirtualMachine>
      headerText={t('Eject ISO')}
      isOpen={isOpen}
      onClose={onClose}
      onSubmit={handleEject}
      submitBtnText={t('Eject')}
      submitBtnVariant={ButtonVariant.primary}
    >
      <Trans t={t}>
        Are you sure you want to eject the mounted ISO <strong>{{ source }}</strong> from{' '}
        <strong>{{ cdromName }}</strong>
      </Trans>
    </TabModal>
  );
};

export default EjectCDROMModal;
