import { useMemo } from 'react';

import {
  type V1VirtualMachine,
  type V1VirtualMachineInstanceMigration,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type ActionDropdownItemType } from '@kubevirt-utils/components/ActionsDropdown/constants';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { getConsoleVirtctlCommand } from '@kubevirt-utils/components/SSHAccess/utils';
import { CONFIRM_VM_ACTIONS, TREE_VIEW_FOLDERS } from '@kubevirt-utils/hooks/useFeatures/constants';
import { useFeatures } from '@kubevirt-utils/hooks/useFeatures/useFeatures';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useIsVMTemplateFeatureEnabled from '@kubevirt-utils/hooks/useVMTemplateFeatureFlag/useIsVMTemplateFeatureEnabled';
import { VirtualMachineModelRef } from '@kubevirt-utils/models';
import { vmimStatuses } from '@kubevirt-utils/resources/vmim/statuses';
import { CROSS_CLUSTER_MIGRATION_ACTION_ID } from '@multicluster/constants';
import { getCluster } from '@multicluster/helpers/selectors';
import useACMExtensionActions from '@multicluster/hooks/useACMExtensionActions/useACMExtensionActions';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import { useK8sModel } from '@openshift-console/dynamic-plugin-sdk';

import { createVirtualMachineActionFactory } from '../VirtualMachineActionFactory';

import { printableVMStatus } from '../../utils/virtualMachineStatuses';
import useClusterStorageMigrationAPI from './storageMigrationApi/useClusterStorageMigrationAPI';
import useActiveVMStorageMigrationPlan from './useActiveVMStorageMigrationPlan';
import useIsMTVInstalled from './useIsMTVInstalled';

type UseVirtualMachineActionsProvider = (
  vm: V1VirtualMachine,
  vmim?: V1VirtualMachineInstanceMigration,
) => [ActionDropdownItemType[], boolean];

const useVirtualMachineActionsProvider: UseVirtualMachineActionsProvider = (vm, vmim) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();
  const { featureEnabled: confirmVMActionsEnabled } = useFeatures(CONFIRM_VM_ACTIONS);

  const virtctlCommand = getConsoleVirtctlCommand(vm);

  const [mtvInstalled] = useIsMTVInstalled();

  const clusterParam = useClusterParam();
  const effectiveCluster = getCluster(vm) ?? clusterParam ?? undefined;

  const storageMigAPI = useClusterStorageMigrationAPI(effectiveCluster);

  const activeStorageMigrationPlan = useActiveVMStorageMigrationPlan(vm, effectiveCluster);

  const acmActions = useACMExtensionActions(vm);

  const [, inFlight] = useK8sModel(VirtualMachineModelRef);

  const { featureEnabled: treeViewFoldersEnabled } = useFeatures(TREE_VIEW_FOLDERS);
  const { featureEnabled: vmTemplatesEnabled, loading: vmTemplatesLoading } =
    useIsVMTemplateFeatureEnabled(effectiveCluster);

  const VirtualMachineActionFactory = useMemo(() => createVirtualMachineActionFactory(t), [t]);

  const actions: ActionDropdownItemType[] = useMemo(() => {
    const crossClusterMigration = acmActions.find(
      (action) => action.id === CROSS_CLUSTER_MIGRATION_ACTION_ID,
    );

    const otherACMActions = acmActions.filter(
      (action) => action.id !== CROSS_CLUSTER_MIGRATION_ACTION_ID,
    );

    const printableStatus = vm?.status?.printableStatus;

    const { Migrating, Paused } = printableVMStatus;

    const currentMigrationExist =
      vmim && ![vmimStatuses.Failed, vmimStatuses.Succeeded].includes(vmim?.status?.phase);

    const isStorageMigration = !!activeStorageMigrationPlan;
    const isComputeMigration =
      !isStorageMigration && (printableStatus === Migrating || !!currentMigrationExist);

    const startOrStopMap: Record<string, ActionDropdownItemType> = {
      default: VirtualMachineActionFactory.stop(vm, createModal, confirmVMActionsEnabled),
      Stopped: VirtualMachineActionFactory.start(vm),
      Stopping: VirtualMachineActionFactory.forceStop(vm),
      Terminating: VirtualMachineActionFactory.forceStop(vm),
    };
    const startOrStop: ActionDropdownItemType =
      startOrStopMap[printableStatus ?? 'default'] ?? startOrStopMap.default;

    const migrateCompute = VirtualMachineActionFactory.migrateCompute(vm, createModal);

    const migrateStorage = VirtualMachineActionFactory.migrateStorage(
      vm,
      createModal,
      storageMigAPI,
    );

    const startMigrationActions = [migrateCompute, migrateStorage];

    if (crossClusterMigration && mtvInstalled) {
      startMigrationActions.unshift(crossClusterMigration);
    }

    let migrationActions = startMigrationActions;
    if (isComputeMigration) {
      migrationActions = [VirtualMachineActionFactory.cancelComputeMigration(vm, vmim)];
    } else if (isStorageMigration) {
      migrationActions = [
        VirtualMachineActionFactory.cancelStorageMigration(vm, activeStorageMigrationPlan),
      ];
    }

    const pauseOrUnpause =
      printableStatus === Paused
        ? VirtualMachineActionFactory.unpause(vm)
        : VirtualMachineActionFactory.pause(vm, createModal, confirmVMActionsEnabled);

    return [
      VirtualMachineActionFactory.controlActions([
        startOrStop,
        pauseOrUnpause,
        VirtualMachineActionFactory.restart(vm, createModal, confirmVMActionsEnabled),
        VirtualMachineActionFactory.reset(vm, createModal, confirmVMActionsEnabled),
      ]),

      VirtualMachineActionFactory.openConsole(vm),
      VirtualMachineActionFactory.clone(vm, createModal),
      VirtualMachineActionFactory.snapshot(vm, createModal),
      VirtualMachineActionFactory.migrationActions(migrationActions),
      VirtualMachineActionFactory.copySSHCommand(vm, virtctlCommand),
      !vmTemplatesLoading &&
        vmTemplatesEnabled &&
        VirtualMachineActionFactory.saveAsTemplate(vm, createModal),
      treeViewFoldersEnabled && VirtualMachineActionFactory.moveToFolder(vm, createModal),
      VirtualMachineActionFactory.editLabels(vm, createModal),
      VirtualMachineActionFactory.delete(vm, createModal),
      ...otherACMActions,
    ].filter(Boolean);
  }, [
    vm,
    vmim,
    activeStorageMigrationPlan,
    createModal,
    confirmVMActionsEnabled,
    virtctlCommand,
    vmTemplatesEnabled,
    vmTemplatesLoading,
    treeViewFoldersEnabled,
    acmActions,
    mtvInstalled,
    storageMigAPI,
    VirtualMachineActionFactory,
  ]);

  return useMemo(() => [actions, !inFlight], [actions, inFlight]);
};

export default useVirtualMachineActionsProvider;
