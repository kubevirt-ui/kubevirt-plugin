import React, { type FC, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { DataSourceModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1beta1DataSource } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { type IoK8sApiCoreV1PersistentVolumeClaim } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import VolumeDestination from '@kubevirt-utils/components/AddBootableVolumeModal/components/VolumeDestination/VolumeDestination';
import VolumeMetadata from '@kubevirt-utils/components/AddBootableVolumeModal/components/VolumeMetadata/VolumeMetadata';
import { initialBootableVolumeState } from '@kubevirt-utils/components/AddBootableVolumeModal/consts';
import {
  type AddBootableVolumeState,
  type SetBootableVolumeFieldType,
} from '@kubevirt-utils/components/AddBootableVolumeModal/types';
import HelpTextIcon from '@kubevirt-utils/components/HelpTextIcon/HelpTextIcon';
import TabModal from '@kubevirt-utils/components/TabModal/TabModal';
import {
  DEFAULT_INSTANCETYPE_LABEL,
  DEFAULT_PREFERENCE_LABEL,
} from '@kubevirt-utils/constants/instancetypes-and-preferences';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { modelToGroupVersionKind, PersistentVolumeClaimModel } from '@kubevirt-utils/models';
import { getPVCSize } from '@kubevirt-utils/resources/bootableresources/selectors';
import { getName, getNamespace, getResourceUrl } from '@kubevirt-utils/resources/shared';
import { getInstanceTypeMatcher, getPreferenceMatcher } from '@kubevirt-utils/resources/vm';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import { type DiskRowDataLayout } from '@kubevirt-utils/resources/vm/utils/disk/constants';
import { formatQuantityString } from '@kubevirt-utils/utils/units';
import { isDNS1123Label } from '@kubevirt-utils/utils/validation';
import PopoverContentWithLightspeedButton from '@lightspeed/components/PopoverContentWithLightspeedButton/PopoverContentWithLightspeedButton';
import { OLSPromptType } from '@lightspeed/utils/prompts';
import { getCluster } from '@multicluster/helpers/selectors';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import { PopoverPosition, Stack, Title } from '@patternfly/react-core';

import { createBootableVolumeFromDisk } from './utils';

type CreateBootableVolumeModalProps = {
  diskObj: DiskRowDataLayout;
  isOpen: boolean;
  onClose: () => void;
  vm: V1VirtualMachine;
};

const CreateBootableVolumeModal: FC<CreateBootableVolumeModalProps> = ({
  diskObj,
  isOpen,
  onClose,
  vm,
}) => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();

  const [pvc, pvcLoaded] = useK8sWatchData<IoK8sApiCoreV1PersistentVolumeClaim>({
    cluster: getCluster(vm),
    groupVersionKind: modelToGroupVersionKind(PersistentVolumeClaimModel),
    name: diskObj.source,
    namespace: diskObj?.namespace,
  });

  const [bootableVolume, setBootableVolume] = useState<AddBootableVolumeState>(() => ({
    ...initialBootableVolumeState,
    bootableVolumeCluster: getCluster(vm),
    bootableVolumeName: `${getName(vm)}-${diskObj.name}`,
    bootableVolumeNamespace: getNamespace(vm),
    labels: {
      [DEFAULT_INSTANCETYPE_LABEL]: getInstanceTypeMatcher(vm)?.name,
      [DEFAULT_PREFERENCE_LABEL]: getPreferenceMatcher(vm)?.name,
    },
    pvcName: diskObj.source,
    pvcNamespace: diskObj?.namespace,
    storageClassName: diskObj?.storageClass === NO_DATA_DASH ? null : diskObj?.storageClass,
  }));

  const setBootableVolumeField: SetBootableVolumeFieldType = useCallback(
    (key, fieldKey) => (value) =>
      setBootableVolume((prevState) => ({
        ...prevState,
        ...(fieldKey
          ? { [key]: { ...(prevState[key] as object), [fieldKey]: value } }
          : { ...prevState, [key]: value }),
      })),
    [],
  );

  const deleteLabel = useCallback((labelKey: string) => {
    setBootableVolume((prev) => {
      const updatedLabels = { ...prev?.labels };
      delete updatedLabels[labelKey];

      return { ...prev, labels: updatedLabels };
    });
  }, []);

  const onSubmit = async (): Promise<void> => {
    const createdDS = await createBootableVolumeFromDisk(diskObj, vm, bootableVolume);

    navigate(getResourceUrl({ model: DataSourceModel, resource: createdDS }));
  };

  useEffect(() => {
    if (!pvcLoaded) return;

    const pvcSize = getPVCSize(pvc);

    const newBootSize = formatQuantityString(pvcSize);

    setBootableVolumeField('size')(newBootSize);
  }, [pvc, pvcLoaded, setBootableVolumeField]);

  return (
    <TabModal<V1beta1DataSource>
      headerText={t('Save as bootable volume')}
      isDisabled={
        !bootableVolume?.labels?.[DEFAULT_PREFERENCE_LABEL] ||
        !isDNS1123Label(bootableVolume?.bootableVolumeName ?? '')
      }
      isOpen={isOpen}
      onClose={onClose}
      onSubmit={onSubmit}
      shouldWrapInForm
    >
      <Stack hasGutter>
        <Title className="pf-v6-u-mt-md" headingLevel="h5">
          {t('Destination details')}
        </Title>
        <VolumeDestination
          bootableVolume={bootableVolume}
          setBootableVolumeField={setBootableVolumeField}
        />
        <Title className="pf-v6-u-mt-md" headingLevel="h5">
          {t('Volume metadata')}{' '}
          <HelpTextIcon
            bodyContent={(hide) => (
              <PopoverContentWithLightspeedButton
                content={t('Set the volume metadata to use the volume as a bootable image.')}
                hide={hide}
                promptType={OLSPromptType.BOOTABLE_VOLUME_METADATA}
              />
            )}
            helpIconClassName="pf-v6-u-ml-xs"
            position={PopoverPosition.right}
          />
        </Title>
        <VolumeMetadata
          bootableVolume={bootableVolume}
          deleteLabel={deleteLabel}
          setBootableVolumeField={setBootableVolumeField}
        />
      </Stack>
    </TabModal>
  );
};

export default CreateBootableVolumeModal;
