import { type FC, useState } from 'react';
import { Trans } from 'react-i18next';

import { DataImportCronModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { DataSourceModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  type V1beta1DataImportCron,
  type V1beta1DataSource,
} from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import ConfirmActionMessage from '@kubevirt-utils/components/ConfirmActionMessage/ConfirmActionMessage';
import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import { notifyBootableVolumeDeleted } from '@kubevirt-utils/hooks/useInFlightToast/cancel/notifyDeletedUploadResources';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { deleteDVAndRelatedResources } from '@kubevirt-utils/resources/bootableresources/helpers';
import { isK8sNotFoundError } from '@kubevirt-utils/resources/errorStatusChecks';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getCluster } from '@multicluster/helpers/selectors';
import { kubevirtK8sDelete } from '@multicluster/k8sRequests';
import { ButtonVariant, Checkbox, Stack, StackItem } from '@patternfly/react-core';

import useUnderlyingPVC from './hooks/useUnderlyingPVC';

type DeleteDataSourceModalProps = {
  dataImportCron?: V1beta1DataImportCron;
  dataSource: V1beta1DataSource;
  isBootableVolume?: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => Promise<void> | void;
};

const DeleteDataSourceModal: FC<DeleteDataSourceModalProps> = ({
  dataImportCron,
  dataSource,
  isBootableVolume,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { t } = useKubevirtTranslation();

  const [deletePVC, setDeletePVC] = useState<boolean>(false);
  const { dataVolume, pvc, sourceExists } = useUnderlyingPVC(dataSource);

  const onDelete = async (): Promise<void> => {
    if (dataImportCron) {
      await kubevirtK8sDelete({
        model: DataImportCronModel,
        resource: dataImportCron,
      });
    }

    try {
      await kubevirtK8sDelete({
        model: DataSourceModel,
        resource: dataSource,
      });
    } catch (error) {
      if (!isK8sNotFoundError(error)) {
        throw error;
      }
    }
    notifyBootableVolumeDeleted(
      getName(dataSource),
      getNamespace(dataSource),
      getCluster(dataSource),
    );

    if (deletePVC && sourceExists) {
      await deleteDVAndRelatedResources(dataVolume, dataSource, pvc);
    }
  };

  return (
    <TabModal<V1beta1DataSource>
      headerText={isBootableVolume ? t('Delete bootable volume?') : t('Delete DataSource?')}
      isOpen={isOpen}
      obj={dataSource}
      onClose={onClose}
      onSubmit={onDelete}
      onSuccess={onSuccess}
      submitBtnText={t('Delete')}
      submitBtnVariant={ButtonVariant.danger}
    >
      <Stack hasGutter>
        <StackItem>
          <ConfirmActionMessage obj={dataSource} />
        </StackItem>
        {sourceExists && (
          <StackItem>
            <Checkbox
              id="delete-pvc-checkbox"
              isChecked={deletePVC}
              label={
                <Trans t={t}>
                  Delete {{ kind: pvc?.kind }} source <b>{{ name: getName(pvc) }}</b> in namespace{' '}
                  <b>{{ namespace: getNamespace(pvc) }}</b>
                </Trans>
              }
              onChange={(_event, val) => setDeletePVC(val)}
            />
          </StackItem>
        )}
      </Stack>
    </TabModal>
  );
};

export default DeleteDataSourceModal;
