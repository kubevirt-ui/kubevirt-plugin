import { type FC } from 'react';

import { type V1DataVolumeTemplateSpec } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import {
  getDataVolumeTemplates,
  getVolumes,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { getCluster } from '@multicluster/helpers/selectors';

import usePVCDiskSource from './hooks/usePVCDiskSource';
import { getSourceFromVolume } from './utils/diskValidation';
import { getDiskModalBySource } from './utils/getDiskModalBySource';
import { type V1DiskModalProps, type V1SubDiskModalProps } from './utils/types';

const DiskModal: FC<V1DiskModalProps> = ({
  createDiskSource,
  createdPVCName,
  defaultFormValues,
  editDiskName,
  getCurrentVM,
  isOpen,
  onClose,
  onSubmit,
  onUploadedDataVolume,
  onUploadStart,
  onUploadStarted,
  vm,
}) => {
  const diskVolume = getVolumes(vm)?.find((volume) => volume.name === editDiskName);
  const dataVolumeTemplate = getDataVolumeTemplates(vm)?.find(
    (dvTemplate) => getName(dvTemplate) === diskVolume?.dataVolume?.name,
  ) as undefined | V1DataVolumeTemplateSpec;

  const namespace = getNamespace(vm);
  const [pvc] = usePVCDiskSource(createdPVCName, namespace, getCluster(vm));

  const editDiskSource = getSourceFromVolume(diskVolume, dataVolumeTemplate);

  const Modal = getDiskModalBySource[
    createDiskSource ?? editDiskSource
  ] as never as FC<V1SubDiskModalProps>;

  return (
    <Modal
      createDiskSource={createDiskSource}
      defaultFormValues={defaultFormValues}
      editDiskName={editDiskName}
      getCurrentVM={getCurrentVM}
      isCreated={!isEmpty(createdPVCName)}
      isOpen={isOpen}
      onClose={onClose}
      onSubmit={onSubmit}
      onUploadedDataVolume={onUploadedDataVolume}
      onUploadStart={onUploadStart}
      onUploadStarted={onUploadStarted}
      pvc={pvc}
      vm={vm}
    />
  );
};

export default DiskModal;
