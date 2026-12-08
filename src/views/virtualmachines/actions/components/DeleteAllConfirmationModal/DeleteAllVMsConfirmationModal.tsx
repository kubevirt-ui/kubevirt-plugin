import { type FC, useState } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { TELEMETRY_VM_ACTION } from '@kubevirt-utils/extensions/telemetry/utils/property-constants';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import useIsACMPage from '@multicluster/useIsACMPage';
import { Modal, ModalBody, ModalHeader, Stack, StackItem } from '@patternfly/react-core';
import { deleteVM } from '@virtualmachines/actions/actions';
import {
  getClusters,
  getNamespaces,
  runActionOnVMs,
} from '@virtualmachines/actions/components/ConfirmMultipleVMActionsModal/utils/utils';

import DeleteAllVMsConfirmation from './components/DeleteAllConfirmation';
import DeleteAllVMsFooter from './components/DeleteAllVMsFooter';
import DeleteAllVMsList from './components/DeleteAllVmsList';
import { DeleteAllVMsTitle } from './components/DeleteAllVMsTitle';
import { DEFAULT_VM_COUNT } from './constants';

import './delete-all-vms.scss';

export type DeleteAllVMsConfirmationModalProps = {
  isOpen: boolean;
  onClose: () => void;
  vms: V1VirtualMachine[];
};

const DeleteAllVMsConfirmationModal: FC<DeleteAllVMsConfirmationModalProps> = ({
  isOpen,
  onClose,
  vms,
}) => {
  const { t } = useKubevirtTranslation();
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showAll, setShowAll] = useState(false);
  const [confirmationValue, setConfirmationValue] = useState<string>('');
  const [searchVirtualMachines, setSearchVirtualMachines] = useState<string>('');
  const [error, setError] = useState<Error | undefined>();
  const isACMPage = useIsACMPage();

  const namespaces = getNamespaces(vms);
  const hasMultipleNamespaces = namespaces.length > 1;
  const clusters = getClusters(vms);
  const hasMultipleClusters = clusters.length > 1 && isACMPage;

  const filteredVMs = searchVirtualMachines
    ? vms.filter((vm) => getName(vm)?.includes(searchVirtualMachines))
    : vms;
  const visibleVMs = showAll ? filteredVMs : filteredVMs.slice(0, DEFAULT_VM_COUNT);
  const numVMs = vms.length;
  const isConfirmed = confirmationValue === numVMs.toString();

  const actionOnVms = (): Promise<void> =>
    runActionOnVMs(vms, deleteVM, TELEMETRY_VM_ACTION.DELETE, 'Delete');

  const handleSearchVirtualMachines = (value: string): void => {
    setSearchVirtualMachines(value);
    setShowAll(false);
  };

  const handleClose = (): void => {
    setShowAll(false);
    setConfirmationValue('');
    setSearchVirtualMachines('');
    setError(undefined);
    onClose();
  };

  const submitHandler = async (): Promise<void> => {
    if (isSubmitting || !isConfirmed) return;
    setIsSubmitting(true);
    setError(undefined);
    try {
      await actionOnVms();
      handleClose();
    } catch (submitError) {
      setError(submitError as Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      onSubmit={submitHandler}
      position="top"
      variant="small"
    >
      <ModalHeader title={t('Delete multiple VirtualMachines?')} titleIconVariant={'warning'} />
      <ModalBody>
        <Stack hasGutter>
          <StackItem>
            <DeleteAllVMsTitle
              clusters={clusters}
              hasMultipleClusters={hasMultipleClusters}
              hasMultipleNamespaces={hasMultipleNamespaces}
              namespaces={namespaces}
              numVMs={numVMs}
            />
          </StackItem>
          <DeleteAllVMsList
            filteredVMs={filteredVMs}
            handleSearchVirtualMachines={handleSearchVirtualMachines}
            hasMultipleClusters={hasMultipleClusters}
            hasMultipleNamespaces={hasMultipleNamespaces}
            searchVirtualMachines={searchVirtualMachines}
            setShowAll={setShowAll}
            showAll={showAll}
            visibleVMs={visibleVMs}
            vms={vms}
          />
          <StackItem>
            <DeleteAllVMsConfirmation
              confirmationValue={confirmationValue}
              numVMs={numVMs}
              setConfirmationValue={setConfirmationValue}
            />
          </StackItem>
        </Stack>
      </ModalBody>
      <DeleteAllVMsFooter
        error={error}
        handleClose={handleClose}
        isConfirmed={isConfirmed}
        isSubmitting={isSubmitting}
        numVMs={numVMs}
        submitHandler={submitHandler}
      />
    </Modal>
  );
};

export default DeleteAllVMsConfirmationModal;
