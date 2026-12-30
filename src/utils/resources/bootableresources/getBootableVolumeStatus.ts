import type {
  V1beta1DataSource,
  V1beta1DataVolume,
} from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { DATA_VOLUME_PHASE } from '@kubevirt-utils/resources/cdi/constants';
import { getStatusConditionReason } from '@kubevirt-utils/resources/shared/conditions';
import { isDataSourceReady } from '@kubevirt-utils/resources/template/hooks/useVmTemplateSource/utils';

export const BOOTABLE_VOLUME_STATUS = {
  CLONING: 'cloning',
  IMPORTING: 'importing',
  PROVISIONING: 'provisioning',
  UPLOADING: 'uploading',
} as const;

type BootableVolumeStatus = (typeof BOOTABLE_VOLUME_STATUS)[keyof typeof BOOTABLE_VOLUME_STATUS];

const isUploadPhase = (phase?: string): boolean =>
  phase === DATA_VOLUME_PHASE.UPLOAD_READY || phase === DATA_VOLUME_PHASE.UPLOAD_SCHEDULED;

export const getBootableVolumeStatus = (
  dataSource: V1beta1DataSource,
  dataVolume: null | undefined | V1beta1DataVolume,
  isCloning: boolean,
): BootableVolumeStatus | undefined => {
  const dataSourcePhase = getStatusConditionReason(dataSource, 'Ready');
  const phase = dataVolume?.status?.phase ?? dataSourcePhase;
  const source = dataVolume?.spec?.source;
  const isUpload = source?.upload !== undefined || isUploadPhase(dataSourcePhase);
  const isTerminal = phase === DATA_VOLUME_PHASE.FAILED || phase === DATA_VOLUME_PHASE.SUCCEEDED;

  if (isUpload && !isTerminal) {
    return isUploadPhase(phase)
      ? BOOTABLE_VOLUME_STATUS.UPLOADING
      : BOOTABLE_VOLUME_STATUS.PROVISIONING;
  }

  if (
    phase === DATA_VOLUME_PHASE.IMPORT_IN_PROGRESS ||
    phase === DATA_VOLUME_PHASE.IMPORT_SCHEDULED ||
    (source?.http && (phase === DATA_VOLUME_PHASE.PENDING || phase === DATA_VOLUME_PHASE.PVC_BOUND))
  ) {
    return BOOTABLE_VOLUME_STATUS.IMPORTING;
  }

  if (isCloning && !source?.http) {
    return BOOTABLE_VOLUME_STATUS.CLONING;
  }

  if (dataVolume && !isDataSourceReady(dataSource)) {
    return BOOTABLE_VOLUME_STATUS.PROVISIONING;
  }

  return undefined;
};
