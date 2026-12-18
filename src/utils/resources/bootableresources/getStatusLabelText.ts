import type { TFunction } from 'i18next';

import type {
  V1beta1DataSource,
  V1beta1DataVolume,
} from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { isDataSourceReady } from '@kubevirt-utils/resources/template/hooks/useVmTemplateSource/utils';

import {
  BOOTABLE_VOLUME_UPLOAD_STATUS,
  getBootableVolumeUploadStatus,
} from './getBootableVolumeUploadStatus';

type GetStatusLabelTextArgs = {
  dataSource: V1beta1DataSource;
  dataVolume?: null | V1beta1DataVolume;
  isCloning: boolean;
  t: TFunction;
};

export const getStatusLabelText = ({
  dataSource,
  dataVolume,
  isCloning,
  t,
}: GetStatusLabelTextArgs): string | undefined => {
  const uploadStatus = getBootableVolumeUploadStatus(dataSource, dataVolume);

  if (uploadStatus === BOOTABLE_VOLUME_UPLOAD_STATUS.UPLOADING) {
    return t('Upload in progress');
  }

  if (uploadStatus === BOOTABLE_VOLUME_UPLOAD_STATUS.PROVISIONING) {
    return t('Provisioning');
  }

  if (isCloning) {
    return t('Clone in progress');
  }

  if (dataVolume && !isDataSourceReady(dataSource)) {
    return t('Provisioning');
  }

  return undefined;
};
