import { type TFunction } from 'i18next';
import produce from 'immer';

import { DataSourceModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1beta1DataSource } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { isUploadCanceledError } from '@kubevirt-utils/hooks/useCDIUpload/errors';
import { type CdiUploadDataFn } from '@kubevirt-utils/hooks/useCDIUpload/types';
import { completeBootableVolumeUpload } from '@kubevirt-utils/hooks/useInFlightToast/completion/uploadCompletion';
import { getBootableVolumeContextLink } from '@kubevirt-utils/hooks/useInFlightToast/completion/uploadLinks';
import { getBootableVolumeUploadKey } from '@kubevirt-utils/hooks/useInFlightToast/keys/uploadKeys';
import { isK8sNotFoundError } from '@kubevirt-utils/resources/errorStatusChecks';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { kubevirtK8sCreate, kubevirtK8sDelete } from '@multicluster/k8sRequests';

import { type DataVolumeSpecFields, getDataVolumeWithSource } from './dataVolumeHelpers';

export type CreateUploadBootableVolumeArgs = {
  cluster?: string;
  dataVolume: DataVolumeSpecFields;
  draftDataSource: V1beta1DataSource;
  namespace: string;
  onDataSourceCreated?: (dataSource: V1beta1DataSource) => void;
  onDataSourceDeleted?: (dataSource: V1beta1DataSource) => void;
  onUploadStart?: (uploadKey: string) => void;
  t: TFunction;
  uploadData: CdiUploadDataFn;
  uploadFile?: File | string;
};

export const createBootableVolumeFromUpload = async ({
  cluster,
  dataVolume,
  draftDataSource,
  namespace,
  onDataSourceCreated,
  onDataSourceDeleted,
  onUploadStart,
  t,
  uploadData,
  uploadFile,
}: CreateUploadBootableVolumeArgs): Promise<V1beta1DataSource> => {
  const bootableVolumeToCreate = getDataVolumeWithSource(dataVolume, namespace, { upload: {} });

  const dataSourceToCreate = produce(draftDataSource, (draftDS) => {
    draftDS.spec.source = {
      pvc: {
        name: getName(bootableVolumeToCreate),
        namespace: getNamespace(bootableVolumeToCreate),
      },
    };
  });

  const volumeName = getName(dataSourceToCreate);
  const volumeNamespace = getNamespace(dataSourceToCreate);
  const uploadKey = getBootableVolumeUploadKey(volumeNamespace, volumeName, cluster);

  const dataSource = await kubevirtK8sCreate<V1beta1DataSource>({
    cluster,
    data: dataSourceToCreate,
    model: DataSourceModel,
  });

  onDataSourceCreated?.(dataSource);

  const deleteCreatedDataSource = async (): Promise<void> => {
    const dataSourceUID = dataSource.metadata?.uid;

    if (!dataSourceUID) {
      throw new Error('Cannot clean up DataSource without a UID');
    }

    try {
      await kubevirtK8sDelete({
        cluster,
        json: {
          apiVersion: 'v1',
          kind: 'DeleteOptions',
          preconditions: { uid: dataSourceUID },
          propagationPolicy: DataSourceModel.propagationPolicy,
        },
        model: DataSourceModel,
        resource: dataSource,
      });
    } catch (error) {
      if (!isK8sNotFoundError(error)) throw error;
    }

    onDataSourceDeleted?.(dataSource);
  };

  onUploadStart?.(uploadKey);

  void uploadData({
    dataVolume: bootableVolumeToCreate,
    file: uploadFile as File,
    uploadKey,
    uploadTrackMetadata: {
      contextLinks: [
        getBootableVolumeContextLink(t, volumeName ?? '', volumeNamespace ?? namespace, cluster),
      ],
      dvCluster: cluster,
      dvName: getName(bootableVolumeToCreate),
      dvNamespace: getNamespace(bootableVolumeToCreate),
      onCancelCleanup: deleteCreatedDataSource,
      resourceName: volumeName,
    },
  })
    .then((expectedGeneration) =>
      completeBootableVolumeUpload({
        dataSource,
        expectedGeneration,
        t,
        uploadKey,
      }),
    )
    .catch(async (error: unknown) => {
      if (!isUploadCanceledError(error)) {
        try {
          await deleteCreatedDataSource();
        } catch (cleanupError) {
          kubevirtConsole.error(
            'Failed to clean up DataSource after upload failure:',
            cleanupError,
          );
        }
      }
    });

  return dataSource;
};
