import type { FC } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';

import { default as useCanClonePVCFromNamespace } from '@kubevirt-utils/hooks/useCanClonePVCFromNamespace/useCanClonePVCFromNamespace';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { isRunning } from '@virtualmachines/utils/utils';

import TabModal from '../TabModal/TabModal';
import AdvancedSettings from './components/AdvancedSettings/AdvancedSettings';
import BootSourceCheckbox from './components/BootSourceCheckbox/BootSourceCheckbox';
import DiskInterfaceSelect from './components/DiskInterfaceSelect/DiskInterfaceSelect';
import DiskSizeInput from './components/DiskSizeInput/DiskSizeInput';
import DiskSourceClonePVCSelect from './components/DiskSourceSelect/components/DiskSourceClonePVCSelect/DiskSourceClonePVCSelect';
import DiskTypeSelect from './components/DiskTypeSelect/DiskTypeSelect';
import PendingChanges from './components/PendingChanges';
import StorageClassAndPreallocation from './components/StorageClassAndPreallocation/StorageClassAndPreallocation';
import { DATAVOLUME_PVC_NAMESPACE, VM_CLUSTER_FIELD } from './components/utils/constants';
import { getDefaultCreateValues, getDefaultEditValues } from './utils/form';
import { diskModalTitle } from './utils/helpers';
import { submit } from './utils/submit';
import type { V1DiskFormState, V1SubDiskModalProps } from './utils/types';
import { SourceTypes } from './utils/types';

const ClonePVCDiskModal: FC<V1SubDiskModalProps> = ({
  editDiskName,
  isCreated,
  isOpen,
  onClose,
  onSubmit,
  pvc,
  vm,
}) => {
  const isVMRunning = isRunning(vm);

  const isEditDisk = !isEmpty(editDiskName);
  const namespace = getNamespace(vm);

  const methods = useForm<V1DiskFormState>({
    defaultValues: isEditDisk
      ? getDefaultEditValues(vm, editDiskName)
      : getDefaultCreateValues(vm, SourceTypes.CLONE_PVC),
    mode: 'all',
  });

  const {
    control,
    formState: { isSubmitting, isValid },
    handleSubmit,
  } = methods;

  const sourceNamespace = useWatch({ control, name: DATAVOLUME_PVC_NAMESPACE });
  const vmCluster = useWatch({ control, name: VM_CLUSTER_FIELD });
  const { blocksCloneAction } = useCanClonePVCFromNamespace(sourceNamespace, namespace, vmCluster);
  const hasClonePermission = isCreated || !blocksCloneAction;

  return (
    <FormProvider {...methods}>
      <TabModal
        closeOnSubmit={isValid}
        headerText={diskModalTitle(isEditDisk, isVMRunning)}
        isDisabled={!isValid || !hasClonePermission}
        isLoading={isSubmitting}
        isOpen={isOpen}
        onClose={onClose}
        onSubmit={() =>
          handleSubmit(async (data) => submit({ data, editDiskName, onSubmit, pvc, vm }))()
        }
        shouldWrapInForm
      >
        <PendingChanges isVMRunning={isVMRunning} />
        <BootSourceCheckbox editDiskName={editDiskName} isDisabled={isVMRunning} vm={vm} />
        {!isCreated && <DiskSourceClonePVCSelect destinationNamespace={namespace} />}
        <DiskSizeInput isCreated={isCreated} namespace={namespace} pvc={pvc} />
        <DiskTypeSelect isVMRunning={isVMRunning} />
        <DiskInterfaceSelect isVMRunning={isVMRunning} />
        {!isCreated && <StorageClassAndPreallocation vm={vm} />}
        <AdvancedSettings
          editDiskName={editDiskName}
          olsObj={pvc}
          showApplyStorageProfileSettings={!isCreated}
          vm={vm}
        />
      </TabModal>
    </FormProvider>
  );
};

export default ClonePVCDiskModal;
