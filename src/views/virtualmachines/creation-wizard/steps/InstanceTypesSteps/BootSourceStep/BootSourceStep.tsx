import React, { FC } from 'react';

import useInstanceTypesAndPreferences from '@kubevirt-utils/hooks/useInstanceTypesAndPreferences';
import { useIsAdmin } from '@kubevirt-utils/hooks/useIsAdmin';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useBootableVolumes from '@kubevirt-utils/resources/bootableresources/hooks/useBootableVolumes';
import { getValidNamespace } from '@kubevirt-utils/utils/utils';
import {
  Radio,
  Split,
  SplitItem,
  Stack,
  StackItem,
  Title,
  TitleSizes,
} from '@patternfly/react-core';
import useInstanceTypeVMStore from '@virtualmachines/creation-wizard/state/instance-type-vm-store/useInstanceTypeVMStore';
import useVMWizardStore from '@virtualmachines/creation-wizard/state/vm-wizard-store/useVMWizardStore';
import BootableVolumeList from '@virtualmachines/creation-wizard/steps/InstanceTypesSteps/BootSourceStep/components/BootableVolumeList/BootableVolumeList';

import AddBootableVolumeButton from './components/AddBootableVolumeButton';
import { getEffectiveVolumeNamespace } from './components/BootableVolumeList/utils/utils';

const BootSourceStep: FC = () => {
  const { t } = useKubevirtTranslation();
  const isAdmin = useIsAdmin();
  const { setUseBootSource, useBootSource, volumeListNamespace } = useInstanceTypeVMStore();
  const { project } = useVMWizardStore();
  const instanceTypesAndPreferencesData = useInstanceTypesAndPreferences(
    getValidNamespace(project),
  );

  const effectiveNamespace = getEffectiveVolumeNamespace(volumeListNamespace, isAdmin);
  const bootableVolumesData = useBootableVolumes(effectiveNamespace);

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
              isChecked={useBootSource}
              label={t('Boot volume')}
              name="boot-volume"
              onChange={() => setUseBootSource(true)}
            />
          </SplitItem>
          <SplitItem isFilled />
          <SplitItem>
            <AddBootableVolumeButton loadError={instanceTypesAndPreferencesData?.loadError} />
          </SplitItem>
        </Split>
      </StackItem>
      {useBootSource && (
        <BootableVolumeList
          bootableVolumesData={bootableVolumesData}
          instanceTypesAndPreferencesData={instanceTypesAndPreferencesData}
        />
      )}
      <StackItem>
        <Radio
          description={t('Assign a boot source for your VM during the customization step.')}
          id="no-boot-volume-option"
          isChecked={!useBootSource}
          label={t('No boot source')}
          name="boot-volume"
          onChange={() => setUseBootSource(false)}
        />
      </StackItem>
    </Stack>
  );
};

export default BootSourceStep;
