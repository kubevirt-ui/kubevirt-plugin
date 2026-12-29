import React, { type FC, useState } from 'react';

import ApplyStorageProfileSettings from '@kubevirt-utils/components/ApplyStorageProfileSettings/ApplyStorageProfileSettings';
import CapacityInput from '@kubevirt-utils/components/CapacityInput/CapacityInput';
import FormGroupHelperText from '@kubevirt-utils/components/FormGroupHelperText/FormGroupHelperText';
import ProjectDropdown from '@kubevirt-utils/components/ProjectDropdown/ProjectDropdown';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getNameValidationMessage } from '@kubevirt-utils/utils/validation';
import {
  ExpandableSection,
  FormGroup,
  Grid,
  GridItem,
  TextInput,
  ValidatedOptions,
} from '@patternfly/react-core';

import { type AddBootableVolumeState, type SetBootableVolumeFieldType } from '../../types';
import DefaultStorageClassAlert from './StorageClass/DefaultStorageClassAlert';
import StorageClassSelect from './StorageClass/StorageClassSelect';

type VolumeDestinationProps = {
  bootableVolume: AddBootableVolumeState;
  isDisabled?: boolean;
  isSnapshotSourceType?: boolean;
  setBootableVolumeField: SetBootableVolumeFieldType;
};

const VolumeDestination: FC<VolumeDestinationProps> = ({
  bootableVolume,
  isDisabled,
  isSnapshotSourceType,
  setBootableVolumeField,
}) => {
  const { t } = useKubevirtTranslation();
  const [showSCAlert, setShowSCAlert] = useState(false);
  const [isVolumeNameTouched, setIsVolumeNameTouched] = useState(false);

  const {
    accessMode,
    bootableVolumeCluster,
    bootableVolumeName,
    bootableVolumeNamespace,
    size,
    storageClassName,
    volumeMode,
  } = bootableVolume || {};

  const volumeNameError = getNameValidationMessage(t, bootableVolumeName ?? '');
  const isVolumeNameEmpty = !bootableVolumeName?.trim();
  const isVolumeNameInvalid = !!volumeNameError && (isVolumeNameTouched || !isVolumeNameEmpty);
  const volumeNameValidated = isVolumeNameInvalid
    ? ValidatedOptions.error
    : ValidatedOptions.default;

  return (
    <>
      <FormGroup fieldId="volume-name" isRequired label={t('Volume name')}>
        <TextInput
          id="volume-name"
          isDisabled={isDisabled}
          onBlur={() => setIsVolumeNameTouched(true)}
          onChange={(_event, value: string) => setBootableVolumeField('bootableVolumeName')(value)}
          type="text"
          validated={volumeNameValidated}
          value={bootableVolumeName ?? ''}
        />
        <FormGroupHelperText validated={isVolumeNameInvalid ? ValidatedOptions.error : undefined}>
          {isVolumeNameInvalid ? volumeNameError : t('Example: windows-server-2022-iso')}
        </FormGroupHelperText>
      </FormGroup>
      <FormGroup label={t('Destination project')}>
        <ProjectDropdown
          cluster={bootableVolumeCluster}
          includeAllProjects={false}
          isDisabled={isDisabled}
          onChange={setBootableVolumeField('bootableVolumeNamespace')}
          selectedProject={bootableVolumeNamespace}
        />
      </FormGroup>

      <Grid hasGutter span={12}>
        <GridItem>
          <CapacityInput
            helperText={
              isSnapshotSourceType && t('Disk size will be determined by the volume snapshot size')
            }
            isDisabled={isDisabled || isSnapshotSourceType}
            label={t('Disk size')}
            onChange={setBootableVolumeField('size')}
            size={size}
          />
        </GridItem>
        <GridItem>
          <StorageClassSelect
            cluster={bootableVolumeCluster}
            isDisabled={isDisabled}
            setShowSCAlert={setShowSCAlert}
            setStorageClassName={setBootableVolumeField('storageClassName')}
            storageClass={storageClassName}
          />
        </GridItem>
        <GridItem>
          <ExpandableSection disabled={isDisabled} isIndented toggleText={t('Advanced settings')}>
            <ApplyStorageProfileSettings
              {...{ accessMode, storageClassName, volumeMode }}
              isDisabled={isDisabled}
              setAccessMode={setBootableVolumeField('accessMode')}
              setVolumeMode={setBootableVolumeField('volumeMode')}
            />
          </ExpandableSection>
        </GridItem>
        {showSCAlert && (
          <GridItem span={12}>
            <DefaultStorageClassAlert />
          </GridItem>
        )}
      </Grid>
    </>
  );
};

export default VolumeDestination;
