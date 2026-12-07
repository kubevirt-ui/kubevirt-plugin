import { type TFunction } from 'i18next';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { produceCdromUploadVolumeState } from '@kubevirt-utils/components/DiskModal/utils/cdromDataProducers';
import {
  createEjectMountedDiskCancelCleanup,
  mountISOToCDROM,
} from '@kubevirt-utils/components/DiskModal/utils/diskOperations';
import {
  logBackgroundUploadError,
  runVmCdromBackgroundUpload,
} from '@kubevirt-utils/components/DiskModal/utils/vmCdromBackgroundUpload';
import type { CdiUploadDataFn } from '@kubevirt-utils/hooks/useCDIUpload/types';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import {
  getDataVolumeName,
  getPVCClaimName,
} from '@kubevirt-utils/resources/vm/utils/disk/selectors';

import { buildDiskState } from '../diskStateBuilders';

export type MountCDROMSubmitParams = {
  cdromName: string;
  cdromUploadKey: string;
  checkUploadReady: () => Promise<void>;
  getCurrentVM?: () => null | undefined | V1VirtualMachine;
  isHotPluggable: boolean;
  isVMRunning: boolean;
  onClose: () => void;
  onSubmit?: (updatedVM: V1VirtualMachine) => Promise<V1VirtualMachine>;
  onUploadStart?: (uploadKey: string) => void;
  selectedISO: string;
  t: TFunction;
  uploadData: CdiUploadDataFn;
  uploadFile?: { file: File; filename: string };
  uploadFilename: string;
  uploadMode: string;
  vm: V1VirtualMachine;
};

export const submitMountCDROM = async ({
  cdromName,
  cdromUploadKey,
  checkUploadReady,
  getCurrentVM,
  isHotPluggable,
  isVMRunning,
  onClose,
  onSubmit,
  onUploadStart,
  selectedISO,
  t,
  uploadData,
  uploadFile,
  uploadFilename,
  uploadMode,
  vm,
}: MountCDROMSubmitParams): Promise<V1VirtualMachine | void> => {
  const diskState = buildDiskState(
    uploadMode,
    selectedISO,
    uploadFile?.file,
    vm,
    cdromName,
    uploadFilename,
  );

  if (!diskState) {
    return;
  }

  if (uploadFile?.file) {
    await checkUploadReady();

    const diskStateForMount = produceCdromUploadVolumeState(
      diskState,
      cdromName,
      isHotPluggable,
      isVMRunning,
    );

    const dvName =
      getName(diskState.dataVolumeTemplate) ??
      getDataVolumeName(diskState.volume) ??
      getPVCClaimName(diskState.volume);

    const vmWithMountedDv = await mountISOToCDROM(vm, diskStateForMount, isHotPluggable);
    const submitResult = await onSubmit?.(vmWithMountedDv);
    const vmAfterMount = submitResult ?? vmWithMountedDv;

    onUploadStart?.(cdromUploadKey);

    runVmCdromBackgroundUpload({
      diskState,
      dvName,
      isHotPluggable,
      onCancelCleanup: createEjectMountedDiskCancelCleanup(
        vmAfterMount,
        cdromName,
        getCurrentVM,
        onSubmit,
      ),
      t,
      uploadData,
      uploadKey: cdromUploadKey,
      vm: vmAfterMount,
    }).catch(logBackgroundUploadError);

    onClose();
    return;
  }

  if (selectedISO) {
    delete diskState.dataVolumeTemplate;
  }

  const updatedVM = await mountISOToCDROM(vm, diskState, isHotPluggable);
  return onSubmit?.(updatedVM);
};
