import type { TFunction } from 'i18next';

import type {
  V1beta1DataSource,
  V1beta1DataVolume,
} from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';

import { BOOTABLE_VOLUME_STATUS, getBootableVolumeStatus } from './getBootableVolumeStatus';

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
  switch (getBootableVolumeStatus(dataSource, dataVolume, isCloning)) {
    case BOOTABLE_VOLUME_STATUS.UPLOADING:
      return t('Upload in progress');
    case BOOTABLE_VOLUME_STATUS.IMPORTING:
      return t('Import in progress');
    case BOOTABLE_VOLUME_STATUS.CLONING:
      return t('Clone in progress');
    case BOOTABLE_VOLUME_STATUS.PROVISIONING:
      return t('Provisioning');
    default:
      return undefined;
  }
};
