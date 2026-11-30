import { type FC } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Alert, AlertVariant, Stack, StackItem } from '@patternfly/react-core';
import MigrationOptionRadioGroup from '@virtualmachines/actions/components/VirtualMachineComputeMigration/components/MigrationOptionRadioGroup';
import NodesTable from '@virtualmachines/actions/components/VirtualMachineComputeMigration/components/NodesTable/NodesTable';
import { MigrationOptions } from '@virtualmachines/actions/components/VirtualMachineComputeMigration/utils/types';

type ComputeMigrationModalContentProps = {
  migrationOption: MigrationOptions;
  priorFailedTargetNode?: string;
  selectedNode: string;
  setMigrationOption: (option: MigrationOptions) => void;
  setSelectedNode: (node: string) => void;
  vm: V1VirtualMachine;
};

const ComputeMigrationModalContent: FC<ComputeMigrationModalContentProps> = ({
  migrationOption,
  priorFailedTargetNode,
  selectedNode,
  setMigrationOption,
  setSelectedNode,
  vm,
}) => {
  const { t } = useKubevirtTranslation();

  return (
    <Stack hasGutter>
      <StackItem>
        <MigrationOptionRadioGroup
          migrationOption={migrationOption}
          setMigrationOption={setMigrationOption}
        />
      </StackItem>
      {migrationOption === MigrationOptions.MANUAL && (
        <StackItem>
          <Alert isInline title={t('Manual node selection')} variant={AlertVariant.info}>
            {t(
              'The listed nodes may not meet scheduling constraints such as affinity rules, or topology constraints set on the VirtualMachine. Migrating to an unsuitable node will fail. It is your responsibility to ensure the selected node can run the workload.',
            )}
          </Alert>
        </StackItem>
      )}
      <StackItem className="compute-migration-modal__table-container">
        {migrationOption === MigrationOptions.MANUAL ? (
          <NodesTable
            handleNodeSelection={setSelectedNode}
            priorFailedTargetNode={priorFailedTargetNode}
            selectedNode={selectedNode}
            vm={vm}
          />
        ) : (
          <div className="compute-migration-modal__placeholder" />
        )}
      </StackItem>
    </Stack>
  );
};

export default ComputeMigrationModalContent;
