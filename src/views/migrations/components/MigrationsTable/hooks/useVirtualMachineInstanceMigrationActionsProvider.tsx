import { useMemo } from 'react';
import { useNavigate } from 'react-router';

import {
  VirtualMachineInstanceMigrationModel,
  VirtualMachineModelGroupVersionKind,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useKubevirtWatchResource from '@kubevirt-utils/hooks/useKubevirtWatchResource/useKubevirtWatchResource';
import { VirtualMachineModelRef } from '@kubevirt-utils/models';
import { asAccessReview } from '@kubevirt-utils/resources/shared/accessReview';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import {
  getMigrationPhase,
  getMigrationTargetNode,
} from '@kubevirt-utils/resources/vmim/selectors';
import { vmimStatuses } from '@kubevirt-utils/resources/vmim/statuses';
import { getCluster } from '@multicluster/helpers/selectors';
import { getVMURL } from '@multicluster/urls/vmUrls';
import { type Action, useK8sModel } from '@openshift-console/dynamic-plugin-sdk';
import ComputeMigrationModal from '@virtualmachines/actions/components/VirtualMachineComputeMigration/ComputeMigrationModal';
import { cancelMigration } from '@virtualmachines/actions/computeMigrationActions';
import { isLiveMigratable } from '@virtualmachines/utils/utils';

import { type MigrationTableDataLayout } from '../utils/utils';

type UseVirtualMachineInstanceMigrationActionsProvider = (
  row: MigrationTableDataLayout,
) => [Action[], boolean, undefined];

const useVirtualMachineInstanceMigrationActionsProvider: UseVirtualMachineInstanceMigrationActionsProvider =
  (row) => {
    const { t } = useKubevirtTranslation();
    const navigate = useNavigate();
    const { createModal } = useModal();
    const { vmim, vmiObj } = row;
    const migrationPhase = getMigrationPhase(vmim);

    const [, inFlight] = useK8sModel(VirtualMachineModelRef);

    const vmName = getName(vmiObj) ?? vmim?.spec?.vmiName;
    const vmNamespace = getNamespace(vmiObj) ?? getNamespace(vmim);
    const cluster = getCluster(vmiObj) ?? getCluster(vmim);

    const [vm, vmLoaded] = useKubevirtWatchResource<V1VirtualMachine>(
      useMemo(
        () => ({
          cluster,
          groupVersionKind: VirtualMachineModelGroupVersionKind,
          name: vmName ?? '',
          namespace: vmNamespace ?? '',
          namespaced: true,
        }),
        [cluster, vmName, vmNamespace],
      ),
    );

    const isTerminalPhase =
      migrationPhase === vmimStatuses.Failed || migrationPhase === vmimStatuses.Succeeded;

    const isRerunDisabled = !vmLoaded || !vm || !isLiveMigratable(vm);

    const rerunDisabledTooltip = useMemo((): string | undefined => {
      if (!vmLoaded || !vm) {
        return t('Loading VirtualMachine');
      }
      if (!isLiveMigratable(vm)) {
        return t('The VirtualMachine is not live migratable');
      }
      return undefined;
    }, [t, vm, vmLoaded]);

    const actions: Action[] = useMemo(() => {
      const items: Action[] = [];

      if (vmName && vmNamespace) {
        items.push({
          cta: () => navigate(getVMURL(cluster ?? '', vmNamespace, vmName)),
          id: 'vmim-action-view-virtual-machine',
          label: t('View VirtualMachine'),
        });
      }

      if (migrationPhase === vmimStatuses.Failed) {
        items.push({
          accessReview: asAccessReview(VirtualMachineInstanceMigrationModel, vmim, 'create'),
          cta: () => {
            if (!vm || isRerunDisabled) {
              return;
            }
            const priorFailedTargetNode = getMigrationTargetNode(vmim);
            createModal?.(({ isOpen, onClose }) => (
              <ComputeMigrationModal
                isOpen={isOpen}
                onClose={onClose}
                priorFailedTargetNode={priorFailedTargetNode}
                vm={vm}
                vmim={vmim}
              />
            ));
          },
          disabled: isRerunDisabled,
          disabledTooltip: rerunDisabledTooltip,
          id: 'vmim-action-rerun-migration',
          label: t('Re-run migration'),
        });
      }

      if (!isTerminalPhase) {
        items.push({
          accessReview: asAccessReview(VirtualMachineInstanceMigrationModel, vmim, 'delete'),
          cta: () => cancelMigration(vmim),
          disabled: !vmim,
          id: 'vmim-action-cancel-migrate',
          label: t('Cancel migration'),
        });
      }

      return items;
    }, [
      cluster,
      createModal,
      isRerunDisabled,
      isTerminalPhase,
      migrationPhase,
      navigate,
      rerunDisabledTooltip,
      t,
      vm,
      vmName,
      vmNamespace,
      vmim,
    ]);

    return useMemo(() => [actions, !inFlight, undefined], [actions, inFlight]);
  };

export default useVirtualMachineInstanceMigrationActionsProvider;
