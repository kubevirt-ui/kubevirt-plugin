import { type TFunction } from 'i18next';

import {
  VirtualMachineModel,
  VirtualMachineSnapshotModel,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type ActionDropdownItemType } from '@kubevirt-utils/components/ActionsDropdown/constants';
import LabelsModal from '@kubevirt-utils/components/LabelsModal/LabelsModal';
import { type ModalComponent } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import BulkSnapshotModal from '@kubevirt-utils/components/SnapshotModal/BulkSnapshotModal';
import SnapshotModal from '@kubevirt-utils/components/SnapshotModal/SnapshotModal';
import { getLabels } from '@kubevirt-utils/resources/shared/metadata';
import { patchVM } from '@kubevirt-utils/resources/vm/utils/patch';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import DeleteAllVMsConfirmationModal from '@virtualmachines/actions/components/DeleteAllConfirmationModal/DeleteAllVMsConfirmationModal';

import { asBulkAccessReview } from './accessReviewUtils';
import { ACTIONS_ID, BULK_ACTIONS_ID } from './hooks/constants';
import {
  getBulkDeleteActionDescription,
  getCommonLabels,
  getLabelsDiffPatch,
  isBulkDeleteActionDisabled,
} from './utils';

type Labels = Record<string, string>;

const submitBulkVMLabels = (
  vms: V1VirtualMachine[],
  commonLabels: Labels,
  newLabels: Labels,
): Promise<unknown[]> =>
  Promise.all(
    vms.map((vm) => patchVM(vm, getLabelsDiffPatch(newLabels, commonLabels, getLabels(vm)))),
  );

export const createControlActionsConfig =
  (t: TFunction) =>
  (controlActions: ActionDropdownItemType[]): ActionDropdownItemType => ({
    cta: null,
    id: ACTIONS_ID.CONTROL_MENU,
    label: t('Control'),
    options: controlActions,
  });

export const createDeleteConfig =
  (t: TFunction) =>
  (
    vms: V1VirtualMachine[],
    createModal: (modal: ModalComponent) => void,
    isTreeViewAction: boolean,
  ): ActionDropdownItemType => ({
    accessReview: asBulkAccessReview(VirtualMachineModel, vms, 'delete'),
    cta: () =>
      createModal(({ isOpen, onClose }) => (
        <DeleteAllVMsConfirmationModal isOpen={isOpen} onClose={onClose} vms={vms} />
      )),
    description: getBulkDeleteActionDescription(vms, t),
    disabled: isBulkDeleteActionDisabled(vms),
    id: BULK_ACTIONS_ID.DELETE,
    label: isTreeViewAction ? t('Delete all VMs') : t('Delete'),
  });

export const createEditLabelsConfig =
  (t: TFunction) =>
  (
    vms: V1VirtualMachine[],
    createModal: (modal: ModalComponent) => void,
    isTreeViewAction: boolean,
  ): ActionDropdownItemType => ({
    accessReview: asBulkAccessReview(VirtualMachineModel, vms, 'patch'),
    cta: (): void => {
      const commonLabels = getCommonLabels(vms);
      const onLabelsSubmit = (newLabels: Labels): Promise<unknown[]> =>
        submitBulkVMLabels(vms, commonLabels, newLabels);

      createModal(({ isOpen, onClose }) => (
        <LabelsModal
          enableAutoAppliedLabels
          initialLabels={commonLabels}
          isOpen={isOpen}
          obj={vms?.[0]}
          onClose={onClose}
          onLabelsSubmit={onLabelsSubmit}
        />
      ));
    },
    disabled: isEmpty(vms),
    id: BULK_ACTIONS_ID.EDIT_LABELS,
    label: isTreeViewAction ? t('Edit VM labels') : t('Edit labels'),
  });

export const createSnapshotConfig =
  (t: TFunction) =>
  (
    vms: V1VirtualMachine[],
    createModal: (modal: ModalComponent) => void,
  ): ActionDropdownItemType => ({
    accessReview: asBulkAccessReview(VirtualMachineSnapshotModel, vms, 'create'),
    cta: () =>
      createModal((props) =>
        vms.length === 1 ? (
          <SnapshotModal vm={vms[0]} {...props} />
        ) : (
          <BulkSnapshotModal vms={vms} {...props} />
        ),
      ),
    id: BULK_ACTIONS_ID.SNAPSHOT,
    label: t('Take snapshot'),
  });
