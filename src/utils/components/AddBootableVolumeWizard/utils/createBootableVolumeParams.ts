import type { TFunction } from 'i18next';

import type { V1beta1DataSource } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import type { DataVolumeSpecFields } from '@kubevirt-utils/components/AddBootableVolumeModal/bootableVolumeSources/dataVolumeHelpers';
import type { TLSCertSourceType } from '@kubevirt-utils/components/TLSCertificateSection/constants';
import type { CdiUploadDataFn } from '@kubevirt-utils/hooks/useCDIUpload/types';

import type { BootableVolumeWizardFormValues } from '../form/types';

export type CommonCreateParams = {
  cluster?: string;
  dataVolume: DataVolumeSpecFields;
  draftDataSource: V1beta1DataSource;
  namespace: string;
};

export type UploadCreateParams = CommonCreateParams & {
  onDataSourceCreated?: (dataSource: V1beta1DataSource) => void;
  onDataSourceDeleted?: (dataSource: V1beta1DataSource) => void;
  onUploadStart?: (uploadKey: string) => void;
  t: TFunction;
  uploadData: CdiUploadDataFn;
  uploadFile: File | string;
};

export type PVCCreateParams = CommonCreateParams & {
  pvcName: string;
  pvcNamespace: string;
};

export type HTTPCreateParams = CommonCreateParams & {
  tlsCertConfigMapName?: string;
  tlsCertificate?: string;
  tlsCertificateRequired?: boolean;
  tlsCertProject?: string;
  tlsCertSource: TLSCertSourceType | undefined;
  url: string;
};

export type RegistryCreateParams = {
  cluster?: string;
  cronExpression: string;
  draftDataSource: V1beta1DataSource;
  password?: string;
  registryURL: string;
  retainRevisions?: number;
  size: string;
  storageClassName?: string;
  username?: string;
};

export type SnapshotCreateParams = {
  cluster?: string;
  draftDataSource: V1beta1DataSource;
  snapshotName: string;
  snapshotNamespace: string;
};

type UploadCreateExtras = Pick<
  UploadCreateParams,
  'onDataSourceCreated' | 'onDataSourceDeleted' | 'onUploadStart' | 't' | 'uploadData'
>;

export const createUploadParams = (
  values: BootableVolumeWizardFormValues,
  common: CommonCreateParams,
  extras: UploadCreateExtras,
): UploadCreateParams => ({
  ...common,
  ...extras,
  uploadFile: values.imageSource.upload.file,
});

export const createPVCParams = (
  values: BootableVolumeWizardFormValues,
  common: CommonCreateParams,
): PVCCreateParams => ({
  ...common,
  pvcName: values.imageSource.existingVolume.name,
  pvcNamespace: values.imageSource.existingVolume.project,
});

export const createHTTPParams = (
  values: BootableVolumeWizardFormValues,
  common: CommonCreateParams,
): HTTPCreateParams => {
  const { url: urlConfig } = values.imageSource;
  return {
    ...common,
    tlsCertConfigMapName: urlConfig.configMapName,
    tlsCertificate: urlConfig.certificate,
    tlsCertificateRequired: urlConfig.tlsCertificateRequired,
    tlsCertProject: urlConfig.project,
    tlsCertSource: urlConfig.certificateSource as TLSCertSourceType | undefined,
    url: urlConfig.imageUrl,
  };
};

export const createRegistryParams = (
  values: BootableVolumeWizardFormValues,
  common: CommonCreateParams,
): RegistryCreateParams => {
  const { diskSize, registry: registryConfig, storageClassName } = values.imageSource;
  return {
    cluster: common.cluster,
    cronExpression: registryConfig.cronExpression,
    draftDataSource: common.draftDataSource,
    password: registryConfig.password,
    registryURL: registryConfig.image,
    retainRevisions: registryConfig.retainRevisions,
    size: diskSize,
    storageClassName,
    username: registryConfig.username,
  };
};

export const createSnapshotParams = (
  values: BootableVolumeWizardFormValues,
  common: CommonCreateParams,
): SnapshotCreateParams => ({
  cluster: common.cluster,
  draftDataSource: common.draftDataSource,
  snapshotName: values.imageSource.existingSnapshot.name,
  snapshotNamespace: values.imageSource.existingSnapshot.project,
});
