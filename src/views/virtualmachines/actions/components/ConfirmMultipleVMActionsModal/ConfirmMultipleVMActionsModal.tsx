import { type FC } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import AckConfirmationModal from '@kubevirt-utils/components/AckConfirmationModal/AckConfirmationModal';
import { mapVMActionTypeToTelemetry } from '@kubevirt-utils/extensions/telemetry/utils/action-source';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { Stack, StackItem } from '@patternfly/react-core';

import VMsCountByNamespacePopoverLink from './components/VMsCountByNamespacePopoverLink';
import { getVMNamesByNamespace, runActionOnVMs } from './utils/utils';

import './ConfirmMultipleVMActionsModal.scss';

type ConfirmMultipleVMActionsModalProps = {
  action: (vm: V1VirtualMachine) => Promise<string | void>;
  actionType: string;
  checkToConfirmMessage?: string;
  excludedVMs?: V1VirtualMachine[];
  excludedVMsReason?: string;
  includedVMsDescription?: string;
  isOpen: boolean;
  onClose: () => void;
  projectName?: string;
  severityVariant?: 'danger' | 'warning';
  vms: V1VirtualMachine[];
};

const ConfirmMultipleVMActionsModal: FC<ConfirmMultipleVMActionsModalProps> = ({
  action,
  actionType,
  checkToConfirmMessage,
  excludedVMs,
  excludedVMsReason,
  includedVMsDescription,
  isOpen,
  onClose,
  severityVariant,
  vms,
}) => {
  const { t } = useKubevirtTranslation();

  const vmsByNamespace = getVMNamesByNamespace(vms);
  const numVMs = vms?.length;

  const hasExcludedVMs = !isEmpty(excludedVMs);
  const excludedVMsByNamespace = getVMNamesByNamespace(excludedVMs);
  const numExcludedVMs = excludedVMs?.length;
  const totalSelectedVMs = numVMs + (numExcludedVMs ?? 0);

  const actionOnVms = async (): Promise<void> => {
    const telemetryAction = mapVMActionTypeToTelemetry(actionType);
    await runActionOnVMs(vms, action, telemetryAction, actionType);
  };

  const defaultBody = (
    <>
      {t('Are you sure you want to')} {t(actionType.toLowerCase())}{' '}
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

  const title = hasExcludedVMs
    ? t('{{actionType}} {{numVMs}} of {{totalVMs}} VirtualMachines?', {
        actionType,
        numVMs,
        totalVMs: totalSelectedVMs,
      })
    : t('{{actionType}} {{numVMs}} VirtualMachines?', { actionType, numVMs });

  return (
    <AckConfirmationModal
      action={actionOnVms}
      actionLabel={t(actionType)}
      actionType={actionType}
      checkToConfirmMessage={checkToConfirmMessage}
      isOpen={isOpen}
      onClose={onClose}
      severityVariant={severityVariant}
      title={title}
    >
      {body}
    </AckConfirmationModal>
  );
};

export default ConfirmMultipleVMActionsModal;
