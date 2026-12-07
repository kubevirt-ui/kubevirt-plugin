import { type FC, type ReactNode, useMemo } from 'react';

import {
  VirtualMachineInstanceMigrationModel,
  VirtualMachineModelGroupVersionKind,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useKubevirtWatchResource from '@kubevirt-utils/hooks/useKubevirtWatchResource/useKubevirtWatchResource';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import {
  getMigrationFailureReason,
  getMigrationTargetNode,
} from '@kubevirt-utils/resources/vmim/selectors';
import { getNoPermissionTooltipContent } from '@kubevirt-utils/utils/utils';
import { getCluster } from '@multicluster/helpers/selectors';
import { getVMURL } from '@multicluster/urls/vmUrls';
import { useAccessReview } from '@openshift-console/dynamic-plugin-sdk';
import { Content, Popover, PopoverPosition, Stack, StackItem } from '@patternfly/react-core';
import ComputeMigrationModal from '@virtualmachines/actions/components/VirtualMachineComputeMigration/ComputeMigrationModal';
import { isLiveMigratable } from '@virtualmachines/utils/utils';

import { type MigrationTableDataLayout } from '../utils/utils';
import MigrationFailedStatusPopoverActions from './MigrationFailedStatusPopoverActions';

type MigrationFailedStatusPopoverProps = {
  children: ReactNode;
  row: MigrationTableDataLayout;
};

const MigrationFailedStatusPopover: FC<MigrationFailedStatusPopoverProps> = ({ children, row }) => {
  const { t } = useKubevirtTranslation();
  const { createModal } = useModal();
  const { vmim, vmiObj } = row;
  const failureReason = getMigrationFailureReason(vmim, vmiObj);

  const vmName = getName(vmiObj) ?? vmim?.spec?.vmiName;
  const vmNamespace = getNamespace(vmiObj) ?? getNamespace(vmim);
  const cluster = getCluster(vmiObj) ?? getCluster(vmim);

  const watchOptions = useMemo(
    () => ({
      cluster,
      groupVersionKind: VirtualMachineModelGroupVersionKind,
      name: vmName ?? '',
      namespace: vmNamespace ?? '',
      namespaced: true,
    }),
    [cluster, vmName, vmNamespace],
  );

  const [vm, vmLoaded] = useKubevirtWatchResource<V1VirtualMachine>(watchOptions);

  const [canCreateMigration] = useAccessReview({
    group: VirtualMachineInstanceMigrationModel.apiGroup,
    namespace: vmNamespace,
    resource: VirtualMachineInstanceMigrationModel.plural,
    verb: 'create',
  });

  const isRerunDisabled = !vmLoaded || !vm || !isLiveMigratable(vm) || !canCreateMigration;

  const getRerunDisabledTooltip = (): string => {
    if (!canCreateMigration) {
      return getNoPermissionTooltipContent(t);
    }
    if (!vmLoaded || !vm) {
      return t('Loading VirtualMachine');
    }
    return t('The VirtualMachine is not live migratable');
  };

  const diagnosticsTo =
    vmName && vmNamespace
      ? `${getVMURL(cluster ?? '', vmNamespace, vmName)}/diagnostics`
      : undefined;

  const openRerunMigration = async (hide: () => void): Promise<void> => {
    if (!vm || isRerunDisabled) {
      return;
    }
    hide();
    createModal?.(({ isOpen, onClose }) => (
      <ComputeMigrationModal
        isOpen={isOpen}
        onClose={onClose}
        priorFailedTargetNode={getMigrationTargetNode(vmim)}
        vm={vm}
        vmim={vmim}
      />
    ));
  };

  return (
    <Popover
      bodyContent={(hide) => (
        <Stack hasGutter>
          <StackItem>
            <Content component="p" data-test="migrations-failed-failure-reason">
              {failureReason ?? t('No failure reason is available.')}
            </Content>
          </StackItem>
          <StackItem>
            <MigrationFailedStatusPopoverActions
              diagnosticsTo={diagnosticsTo}
              isRerunDisabled={isRerunDisabled}
              onRerun={() => void openRerunMigration(hide)}
              rerunDisabledTooltip={getRerunDisabledTooltip()}
            />
          </StackItem>
        </Stack>
      )}
      data-test="migrations-failed-status-popover"
      headerContent={t('Failure reason')}
      position={PopoverPosition.right}
    >
      <>{children}</>
    </Popover>
  );
};

export default MigrationFailedStatusPopover;
