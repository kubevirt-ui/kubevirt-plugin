import { type FC, useCallback, useState } from 'react';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstanceMigration,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import { TELEMETRY_VM_ACTION } from '@kubevirt-utils/extensions/telemetry/utils/property-constants';
import { logVMActionPerformed } from '@kubevirt-utils/extensions/telemetry/vm-actions';
import { logVMMigrationStarted } from '@kubevirt-utils/extensions/telemetry/vm-migration';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useVirtualMachineInstanceMigration from '@kubevirt-utils/resources/vmi/hooks/useVirtualMachineInstanceMigration';
import { getMigrationPhase } from '@kubevirt-utils/resources/vmim/selectors';
import { vmimStatuses } from '@kubevirt-utils/resources/vmim/statuses';
import { ModalVariant } from '@patternfly/react-core';
import { cancelFailedMigrationIfPresent, migrateVM } from '@virtualmachines/actions/actions';
import ComputeMigrationModalContent from '@virtualmachines/actions/components/VirtualMachineComputeMigration/components/ComputeMigrationModalContent';
import { MigrationOptions } from '@virtualmachines/actions/components/VirtualMachineComputeMigration/utils/types';

import useShowComputeMigrationStartedToast from './hooks/useShowComputeMigrationStartedToast';

import './ComputeMigrationModal.scss';

type ComputeMigrationModalProps = {
  isOpen: boolean;
  onClose: () => void;
  priorFailedTargetNode?: string;
  vm: V1VirtualMachine;
  vmim?: V1VirtualMachineInstanceMigration;
};

const ComputeMigrationModal: FC<ComputeMigrationModalProps> = ({
  isOpen,
  onClose,
  priorFailedTargetNode: initialPriorFailedTargetNode,
  vm,
  vmim,
}) => {
  const { t } = useKubevirtTranslation();
  const showComputeMigrationStartedToast = useShowComputeMigrationStartedToast();
  const latestVmim = useVirtualMachineInstanceMigration(vm);

  const [migrationOption, setMigrationOption] = useState<MigrationOptions>(
    MigrationOptions.AUTOMATIC,
  );
  const [selectedNode, setSelectedNode] = useState<string>('');
  const [priorFailedTargetNode, setPriorFailedTargetNode] = useState(initialPriorFailedTargetNode);

  const resetFormState = useCallback((): void => {
    setMigrationOption(MigrationOptions.AUTOMATIC);
    setSelectedNode('');
    setPriorFailedTargetNode(initialPriorFailedTargetNode);
  }, [initialPriorFailedTargetNode]);

  const handleClose = useCallback((): void => {
    resetFormState();
    onClose();
  }, [onClose, resetFormState]);

  const activeVmim = latestVmim ?? vmim;

  const runMigration = useCallback(
    async (option: MigrationOptions, node: string): Promise<void> => {
      if (activeVmim && getMigrationPhase(activeVmim) === vmimStatuses.Failed) {
        await cancelFailedMigrationIfPresent(activeVmim);
      }
      const targetNode = option === MigrationOptions.MANUAL ? node : undefined;
      logVMMigrationStarted(vm, {
        targetNode,
        targetNodeSpecified: option === MigrationOptions.MANUAL,
      });
      logVMActionPerformed(TELEMETRY_VM_ACTION.MIGRATE, vm);
      await migrateVM(vm, targetNode);

      showComputeMigrationStartedToast(vm);
    },
    [activeVmim, showComputeMigrationStartedToast, vm],
  );

  const isMigrateDisabled = migrationOption === MigrationOptions.MANUAL && !selectedNode;

  return (
    <TabModal
      closeOnSubmit
      headerDescription={t('Select the target Node to migrate your VirtualMachine to.')}
      headerText={t('Migrate VirtualMachine to a different Node')}
      isDisabled={isMigrateDisabled}
      isOpen={isOpen}
      modalVariant={ModalVariant.large}
      obj={vm}
      onClose={handleClose}
      onSubmit={async () => runMigration(migrationOption, selectedNode)}
      positionTop={false}
      submitBtnText={t('Migrate VirtualMachine')}
    >
      <ComputeMigrationModalContent
        migrationOption={migrationOption}
        priorFailedTargetNode={priorFailedTargetNode}
        selectedNode={selectedNode}
        setMigrationOption={setMigrationOption}
        setSelectedNode={setSelectedNode}
        vm={vm}
      />
    </TabModal>
  );
};

export default ComputeMigrationModal;
