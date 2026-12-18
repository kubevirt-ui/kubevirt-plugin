import { type FC } from 'react';
import { useController, useWatch } from 'react-hook-form';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  Radio,
  Split,
  SplitItem,
  Stack,
  StackItem,
  Title,
  TitleSizes,
} from '@patternfly/react-core';
import BootableVolumeList from '@virtualmachines/wizard/components/BootableVolumeList/BootableVolumeList';
import { useVMWizardForm } from '@virtualmachines/wizard/form/VMWizardFormProvider';

import AddBootableVolumeButton from './components/AddBootableVolumeButton';
import BootSourceIsoOptions from './components/BootSourceIsoOptions';
import useBootSourceBootVolumeStep from './hooks/useBootSourceBootVolumeStep';

const BootSourceStep: FC = () => {
  const { t } = useKubevirtTranslation();
  const { control, setValue } = useVMWizardForm();

  const useBootSource = useWatch({ control, name: 'instanceType.useBootSource' });

  const {
    field: { onChange, value },
  } = useController({
    control,
    name: 'instanceType.useBootSource',
    rules: { deps: 'instanceType.bootVolume' },
  });

  const {
    addBootableVolume: {
      canCreate,
      cluster: addVolumeCluster,
      lockedPreference,
      namespace: addVolumeNamespace,
      onCreateVolume,
      onDeleteVolume,
      onSelectBootableVolume,
      onUploadStart,
    },
    bootableVolumesData,
    cluster,
    guestOperatingSystem,
    instanceTypesAndPreferencesData,
    selectedTableRow,
    volumeListNamespace,
  } = useBootSourceBootVolumeStep({ useBootSource: value });

  return (
    <Stack hasGutter>
      <StackItem>
        <Title headingLevel="h1" size={TitleSizes.lg}>
          {t('Boot source')}
        </Title>
      </StackItem>
      <StackItem>{t('Select a boot source (volume or ISO) now or configure it later.')}</StackItem>
      <StackItem>
        <Split>
          <SplitItem>
            <Radio
              description={t('Create your VM from an existing boot source or add a new one.')}
              id="boot-volume-option"
              isChecked={value}
              label={t('Boot volume')}
              name="boot-volume"
              onChange={() => onChange(true)}
            />
          </SplitItem>
          <SplitItem isFilled />
          <SplitItem>
            {useBootSource && (
              <AddBootableVolumeButton loadError={instanceTypesAndPreferencesData?.loadError} />
            )}
          </SplitItem>
        </Split>
      </StackItem>
      {value && (
        <>
          <BootableVolumeList
            addVolumeNamespace={addVolumeNamespace}
            bootableVolumesData={bootableVolumesData}
            canCreateVolume={canCreate}
            cluster={addVolumeCluster ?? cluster}
            guestOperatingSystem={guestOperatingSystem}
            instanceTypesAndPreferencesData={instanceTypesAndPreferencesData}
            loadError={instanceTypesAndPreferencesData?.loadError}
            lockedPreference={lockedPreference}
            onCreateVolume={onCreateVolume}
            onDeleteVolume={onDeleteVolume}
            onSelectBootableVolume={onSelectBootableVolume}
            onUploadStart={onUploadStart}
            onVolumeListNamespaceChange={(namespace) =>
              setValue('instanceType.volumeNamespace', namespace)
            }
            selectedTableRow={selectedTableRow}
            volumeListNamespace={volumeListNamespace}
          />
          <StackItem>
            <BootSourceIsoOptions />
          </StackItem>
        </>
      )}
      <StackItem>
        <Radio
          description={t('Assign a boot source for your VM during the customization step.')}
          id="no-boot-volume-option"
          isChecked={!value}
          label={t('No boot source')}
          name="boot-volume"
          onChange={() => onChange(false)}
        />
      </StackItem>
    </Stack>
  );
};

export default BootSourceStep;
