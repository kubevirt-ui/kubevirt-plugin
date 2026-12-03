import { type FC, useMemo } from 'react';

import { VirtualMachineInstanceMigrationModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import HidableTooltip from '@kubevirt-utils/components/HidableTooltip/HidableTooltip';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getNoPermissionTooltipContent, isAllNamespaces } from '@kubevirt-utils/utils/utils';
import { useAccessReview } from '@openshift-console/dynamic-plugin-sdk';
import { Button, ButtonSize, ButtonVariant } from '@patternfly/react-core';
import { getVMNamesByNamespace } from '@virtualmachines/actions/components/ConfirmMultipleVMActionsModal/utils/utils';

import {
  getFailedSelectedMigrations,
  getVirtualMachinesForRerun,
  isFailedMigrationRow,
} from '../utils/migrationRerunUtils';
import { type MigrationTableDataLayout } from '../utils/utils';
import MigrationsBulkRerunConfirmModal from './MigrationsBulkRerunConfirmModal';

type MigrationsBulkRerunButtonProps = {
  onRerunComplete?: () => void;
  selectedMigrations: MigrationTableDataLayout[];
};

const MigrationsBulkRerunButton: FC<MigrationsBulkRerunButtonProps> = ({
  onRerunComplete,
  selectedMigrations,
}) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();
  const activeNamespace = useActiveNamespace();

  const vmsToRerun = useMemo(() => {
    const failedRows = getFailedSelectedMigrations(selectedMigrations);
    return getVirtualMachinesForRerun(failedRows);
  }, [selectedMigrations]);

  const failedCount = vmsToRerun.length;
  const hasMixedSelection = useMemo(
    () => selectedMigrations.some((row) => !isFailedMigrationRow(row)),
    [selectedMigrations],
  );
  const accessNamespace = isAllNamespaces(activeNamespace)
    ? getNamespace(vmsToRerun[0])
    : activeNamespace;

  const [canCreateMigration] = useAccessReview({
    group: VirtualMachineInstanceMigrationModel.apiGroup,
    namespace: accessNamespace,
    resource: VirtualMachineInstanceMigrationModel.plural,
    verb: 'create',
  });

  const isDisabled = failedCount === 0 || !canCreateMigration;

  const disabledTooltip =
    failedCount === 0
      ? t('Select at least one failed migration')
      : getNoPermissionTooltipContent(t);

  const openConfirmModal = (): void => {
    const vmsByNamespace = getVMNamesByNamespace(vmsToRerun);
    createModal?.(({ isOpen, onClose }) => (
      <MigrationsBulkRerunConfirmModal
        failedCount={failedCount}
        hasMixedSelection={hasMixedSelection}
        isOpen={isOpen}
        onClose={onClose}
        onRerunComplete={onRerunComplete}
        selectedMigrations={selectedMigrations}
        vmsByNamespace={vmsByNamespace}
      />
    ));
  };

  return (
    <HidableTooltip content={disabledTooltip} hidden={!isDisabled}>
      <Button
        data-test="migrations-bulk-rerun"
        isAriaDisabled={isDisabled}
        isDisabled={isDisabled}
        onClick={() => {
          if (!isDisabled) {
            openConfirmModal();
          }
        }}
        size={ButtonSize.sm}
        variant={ButtonVariant.secondary}
      >
        {t('Re-run migration ({{count}})', { count: failedCount })}
      </Button>
    </HidableTooltip>
  );
};

export default MigrationsBulkRerunButton;
