import { type FC } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  Button,
  ButtonVariant,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Stack,
} from '@patternfly/react-core';

import BulkMigrateFailedToStartSection from './BulkMigrateFailedToStartSection';
import BulkMigrateMonitorMigrationsSection from './BulkMigrateMonitorMigrationsSection';

export type BulkMigrateFailuresModalState = {
  failedToStartCount: number;
  failedToStartVmsByNamespace: Record<string, string[]>;
  totalCount: number;
};

type BulkMigrateFailuresModalProps = BulkMigrateFailuresModalState & {
  isOpen: boolean;
  onClose: () => void;
  vms: V1VirtualMachine[];
};

const BulkMigrateFailuresModal: FC<BulkMigrateFailuresModalProps> = ({
  failedToStartCount,
  failedToStartVmsByNamespace,
  isOpen,
  onClose,
  totalCount,
  vms,
}) => {
  const { t } = useKubevirtTranslation();

  return (
    <Modal isOpen={isOpen} onClose={onClose} variant="small">
      <ModalHeader title={t('Bulk migration')} titleIconVariant="warning" />
      <ModalBody>
        <Stack hasGutter>
          <BulkMigrateFailedToStartSection
            failedToStartCount={failedToStartCount}
            failedToStartVmsByNamespace={failedToStartVmsByNamespace}
            totalCount={totalCount}
          />
          <BulkMigrateMonitorMigrationsSection onClose={onClose} vms={vms} />
        </Stack>
      </ModalBody>
      <ModalFooter>
        <Button
          data-test="bulk-migrate-failures-close"
          onClick={onClose}
          variant={ButtonVariant.primary}
        >
          {t('Close')}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default BulkMigrateFailuresModal;
