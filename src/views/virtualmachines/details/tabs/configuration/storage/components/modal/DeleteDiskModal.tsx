import { type FC, useMemo, useState } from 'react';

import { DataVolumeModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachine, type V1Volume } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import ConfirmActionMessage from '@kubevirt-utils/components/ConfirmActionMessage/ConfirmActionMessage';
import { CONFIRM_ACTIONS } from '@kubevirt-utils/components/ConfirmActionMessage/constants';
import { getRemoveHotplugPromise } from '@kubevirt-utils/components/DiskModal/utils/hotplugHelpers';
import { produceVMDisks } from '@kubevirt-utils/components/DiskModal/utils/vmProducers';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import { TELEMETRY_HOTPLUG_OPERATION } from '@kubevirt-utils/extensions/telemetry/utils/telemetry-event-constants';
import { logVMDiskHotplug } from '@kubevirt-utils/extensions/telemetry/vm-storage';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  buildOwnerReference,
  compareOwnerReferences,
} from '@kubevirt-utils/resources/shared/ownerReferences';
import {
  getDataVolumeTemplates,
  getDisks,
  getVolumes,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { getCluster } from '@multicluster/helpers/selectors';
import { kubevirtK8sUpdate } from '@multicluster/k8sRequests';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';
import { ButtonVariant, Checkbox, Stack, StackItem } from '@patternfly/react-core';

import { updateDisks } from '../../../details/utils/vmDiskUtils';
import useVolumeOwnedResource from './hooks/useVolumeOwnedResource';
import { deleteOwnedVolumeResource } from './utils/deleteOwnedVolumeResource';

type DeleteDiskModalProps = {
  isHotPluginVolume: boolean;
  isOpen: boolean;
  onClose: () => void;
  vm: V1VirtualMachine;
  volume: V1Volume;
};

const DeleteDiskModal: FC<DeleteDiskModalProps> = ({
  isHotPluginVolume,
  isOpen,
  onClose,
  vm,
  volume,
}) => {
  const { t } = useKubevirtTranslation();
  const [deleteOwnedResource, setDeleteOwnedResource] = useState(false);

  const diskName = volume?.name;

  const {
    error: loadingError,
    loaded,
    volumeResource,
    volumeResourceModel,
    volumeResourceName,
  } = useVolumeOwnedResource(vm, volume);

  const updatedVirtualMachine = useMemo(() => {
    const updatedDisks = (getDisks(vm) ?? [])?.filter(({ name }) => name !== diskName);
    const updatedVolumes = (getVolumes(vm) ?? [])?.filter(({ name }) => name !== diskName);
    const updatedDataVolumeTemplates = (getDataVolumeTemplates(vm) || [])?.filter(
      (dvt) => dvt?.metadata?.name !== volumeResourceName,
    );

    const updatedVM = produceVMDisks(vm, (vmDraft: V1VirtualMachine) => {
      vmDraft.spec.template.spec.domain.devices.disks = updatedDisks;
      vmDraft.spec.template.spec.volumes = updatedVolumes;
      vmDraft.spec.dataVolumeTemplates = updatedDataVolumeTemplates;
    });
    return updatedVM;
  }, [vm, diskName, volumeResourceName]);

  const onSubmit = async (
    updatedVM: V1VirtualMachine,
  ): Promise<K8sResourceCommon | undefined | void> => {
    const deletePromise = isHotPluginVolume
      ? getRemoveHotplugPromise(vm, diskName)
      : updateDisks(updatedVM);

    await deletePromise;

    if (isHotPluginVolume) {
      logVMDiskHotplug(TELEMETRY_HOTPLUG_OPERATION.REMOVE);
    }

    if (!volumeResource) {
      return;
    }

    if (deleteOwnedResource) {
      if (volumeResourceModel) {
        await deleteOwnedVolumeResource(volumeResource, volumeResourceModel);
      }
      return;
    }

    // we don't need to delete the owned resource
    // so we remove the resource's ownerReference from the owned resource
    const vmOwnerRef = buildOwnerReference(updatedVM);
    const updatedVolumeOwnerReferences = volumeResource?.metadata?.ownerReferences?.filter(
      (ref) => !compareOwnerReferences(ref, vmOwnerRef),
    );
    const updatedResourceVolume = { ...volumeResource };
    updatedResourceVolume.metadata.ownerReferences = updatedVolumeOwnerReferences;
    return kubevirtK8sUpdate({
      cluster: getCluster(vm),
      data: updatedResourceVolume,
      model: volumeResourceModel,
      name: updatedResourceVolume?.metadata?.name,
      ns: updatedResourceVolume?.metadata?.namespace,
    });
  };

  return (
    <TabModal<K8sResourceCommon>
      headerText={t('Detach disk?')}
      isOpen={isOpen}
      modalError={loadingError}
      obj={updatedVirtualMachine}
      onClose={onClose}
      onSubmit={onSubmit}
      submitBtnText={t('Detach')}
      submitBtnVariant={ButtonVariant.danger}
    >
      <Stack hasGutter>
        <StackItem>
          <ConfirmActionMessage
            action={CONFIRM_ACTIONS.detach}
            obj={{
              metadata: { name: diskName },
            }}
          />
        </StackItem>
        {loaded && (
          <StackItem>
            {volumeResource && (
              <Checkbox
                id="delete-owned-resource"
                isChecked={deleteOwnedResource}
                label={t('Delete {{volumeResourceName}} {{modelLabel}}', {
                  modelLabel:
                    volumeResourceModel === DataVolumeModel
                      ? `${volumeResourceModel.label} and PVC`
                      : volumeResourceModel.label,
                  volumeResourceName,
                })}
                onChange={(_event, val) => setDeleteOwnedResource(val)}
              />
            )}
          </StackItem>
        )}

        {!loaded && !loadingError && <Loading />}
      </Stack>
    </TabModal>
  );
};

export default DeleteDiskModal;
