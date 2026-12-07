import { type FC } from 'react';

import AckConfirmationModal from '@kubevirt-utils/components/AckConfirmationModal/AckConfirmationModal';
import { default as useKubevirtToast } from '@kubevirt-utils/hooks/useKubevirtToast/useKubevirtToast';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { Alert, AlertVariant, Stack, StackItem } from '@patternfly/react-core';
import VMsCountByNamespacePopoverLink from '@virtualmachines/actions/components/ConfirmMultipleVMActionsModal/components/VMsCountByNamespacePopoverLink';

import { performMigrationsBulkRerun } from '../utils/performMigrationsBulkRerun';
import { type MigrationTableDataLayout } from '../utils/utils';

type MigrationsBulkRerunConfirmModalProps = {
  failedCount: number;
  hasMixedSelection: boolean;
  isOpen: boolean;
  onClose: () => void;
  onRerunComplete?: () => void;
  selectedMigrations: MigrationTableDataLayout[];
  vmsByNamespace: Record<string, string[]>;
};

const MigrationsBulkRerunConfirmModal: FC<MigrationsBulkRerunConfirmModalProps> = ({
  failedCount,
  hasMixedSelection,
  isOpen,
  onClose,
  onRerunComplete,
  selectedMigrations,
  vmsByNamespace,
}) => {
  const { t } = useKubevirtTranslation();
  const { addDangerToast } = useKubevirtToast();

  const rerunMigrations = async (): Promise<void> => {
    try {
      await performMigrationsBulkRerun(selectedMigrations);
      onRerunComplete?.();
    } catch (error) {
      kubevirtConsole.error('Failed to re-run migration:', error);
      addDangerToast({
        title: t('Failed to re-run migration'),
      });
    }
  };

  return (
    <AckConfirmationModal
      action={rerunMigrations}
      actionLabel={t('Re-run migration')}
      actionType="migrate"
      isOpen={isOpen}
      onClose={onClose}
      title={t('Re-run migration for {{numVMs}} VirtualMachine(s)?', { numVMs: failedCount })}
    >
      <Stack hasGutter>
        {hasMixedSelection && (
          <StackItem>
            <Alert
              data-test="migrations-bulk-rerun-mixed-selection-alert"
              isInline
              title={t('Mixed selection')}
              variant={AlertVariant.warning}
            >
              {t('Only the {{count}} failed VirtualMachines from your selection will be re-run.', {
                count: failedCount,
              })}
            </Alert>
          </StackItem>
        )}
        <StackItem>
          {t('Are you sure you want to re-run migration for')}{' '}
          <VMsCountByNamespacePopoverLink suffix="?" vmsByNamespace={vmsByNamespace} />
        </StackItem>
        <StackItem data-test="migrations-bulk-rerun-auto-node-message">
          {t('Target nodes will be automatically assigned.')}
        </StackItem>
      </Stack>
    </AckConfirmationModal>
  );
};

export default MigrationsBulkRerunConfirmModal;
