import { type FC, useEffect, useState } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import AckConfirmationModal from '@kubevirt-utils/components/AckConfirmationModal/AckConfirmationModal';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import { Stack, StackItem } from '@patternfly/react-core';
import { migrateVM } from '@virtualmachines/actions/actions';
import useShowComputeMigrationStartedToast from '@virtualmachines/actions/components/VirtualMachineComputeMigration/hooks/useShowComputeMigrationStartedToast';

import BulkMigrateFailuresModal from './components/BulkMigrateFailuresModal';
import VMsCountByNamespacePopoverLink from './components/VMsCountByNamespacePopoverLink';
import { runBulkMigrateWithOutcome } from './utils/bulkMigrateUtils';
import { getVMNamesByNamespace } from './utils/utils';

import './ConfirmMultipleVMActionsModal.scss';

type ConfirmBulkComputeMigrationModalProps = {
  excludedVMs?: V1VirtualMachine[];
  excludedVMsReason?: string;
  includedVMsDescription?: string;
  isOpen: boolean;
  onClose: () => void;
  vms: V1VirtualMachine[];
};

const ConfirmBulkComputeMigrationModal: FC<ConfirmBulkComputeMigrationModalProps> = ({
  excludedVMs,
  excludedVMsReason,
  includedVMsDescription,
  isOpen,
  onClose,
  vms,
}) => {
  const { t } = useKubevirtTranslation();
  const showComputeMigrationStartedToast = useShowComputeMigrationStartedToast();
  const [migrateFailures, setMigrateFailures] = useState<{
    failedToStartCount: number;
    failedToStartVmsByNamespace: Record<string, string[]>;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setMigrateFailures(null);
    }
  }, [isOpen]);

  if (migrateFailures) {
    return (
      <BulkMigrateFailuresModal
        failedToStartCount={migrateFailures.failedToStartCount}
        failedToStartVmsByNamespace={migrateFailures.failedToStartVmsByNamespace}
        isOpen={isOpen}
        onClose={onClose}
        totalCount={vms.length}
        vms={vms}
      />
    );
  }

  const vmsByNamespace = getVMNamesByNamespace(vms);
  const numVMs = vms?.length;

  const hasExcludedVMs = !isEmpty(excludedVMs);
  const excludedVMsByNamespace = getVMNamesByNamespace(excludedVMs);
  const numExcludedVMs = excludedVMs?.length;
  const totalSelectedVMs = numVMs + (numExcludedVMs ?? 0);

  const migrateVms = async (): Promise<void | false> => {
    const outcome = await runBulkMigrateWithOutcome(vms, migrateVM);
    if (outcome.failedToStartCount > 0) {
      setMigrateFailures({
        failedToStartCount: outcome.failedToStartCount,
        failedToStartVmsByNamespace: outcome.failedToStartVmsByNamespace,
      });
      return false;
    }

    showComputeMigrationStartedToast(vms);
  };

  const defaultBody = (
    <>
      {t('Are you sure you want to')} {t('migrate')}{' '}
      <VMsCountByNamespacePopoverLink suffix="?" vmsByNamespace={vmsByNamespace} />
    </>
  );

  const bodyWithExcludedVMs = (
    <Stack hasGutter>
      <StackItem>
        <VMsCountByNamespacePopoverLink vmsByNamespace={excludedVMsByNamespace} />{' '}
        {excludedVMsReason}
      </StackItem>
      <StackItem>
        <VMsCountByNamespacePopoverLink vmsByNamespace={vmsByNamespace} /> {includedVMsDescription}
      </StackItem>
    </Stack>
  );

  const body = hasExcludedVMs ? bodyWithExcludedVMs : defaultBody;

  const actionType = 'Migrate';

  const title = hasExcludedVMs
    ? t('{{actionType}} {{numVMs}} of {{totalVMs}} VirtualMachines?', {
        actionType,
        numVMs,
        totalVMs: totalSelectedVMs,
      })
    : t('{{actionType}} {{numVMs}} VirtualMachines?', { actionType, numVMs });

  return (
    <AckConfirmationModal
      action={migrateVms}
      actionLabel={t('Migrate')}
      actionType="Migrate"
      isOpen={isOpen}
      onClose={onClose}
      title={title}
    >
      {body}
    </AckConfirmationModal>
  );
};

export default ConfirmBulkComputeMigrationModal;
