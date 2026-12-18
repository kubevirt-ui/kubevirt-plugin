import type {
  V1beta1DataSource,
  V1beta1DataVolume,
} from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { DATA_VOLUME_PHASE } from '@kubevirt-utils/resources/cdi/constants';
import { getStatusConditionReason } from '@kubevirt-utils/resources/shared/conditions';

export const BOOTABLE_VOLUME_UPLOAD_STATUS = {
  PROVISIONING: 'provisioning',
  UPLOADING: 'uploading',
} as const;

type BootableVolumeUploadStatus =
  (typeof BOOTABLE_VOLUME_UPLOAD_STATUS)[keyof typeof BOOTABLE_VOLUME_UPLOAD_STATUS];

export const getBootableVolumeUploadStatus = (
  dataSource: V1beta1DataSource,
  dataVolume?: null | V1beta1DataVolume,
): BootableVolumeUploadStatus | undefined => {
  const dataSourcePhase = getStatusConditionReason(dataSource, 'Ready');
  const dataVolumePhase = dataVolume?.status?.phase;
  const phase = dataVolumePhase ?? dataSourcePhase;
  const isUpload =
    dataVolume?.spec?.source?.upload !== undefined ||
    dataSourcePhase === DATA_VOLUME_PHASE.UPLOAD_READY ||
    dataSourcePhase === DATA_VOLUME_PHASE.UPLOAD_SCHEDULED;

  if (!isUpload || phase === DATA_VOLUME_PHASE.FAILED) return undefined;
  if (phase === DATA_VOLUME_PHASE.SUCCEEDED) return undefined;

  const isUploadInProgress =
    phase === DATA_VOLUME_PHASE.UPLOAD_READY || phase === DATA_VOLUME_PHASE.UPLOAD_SCHEDULED;

  return isUploadInProgress
    ? BOOTABLE_VOLUME_UPLOAD_STATUS.UPLOADING
    : BOOTABLE_VOLUME_UPLOAD_STATUS.PROVISIONING;
};
