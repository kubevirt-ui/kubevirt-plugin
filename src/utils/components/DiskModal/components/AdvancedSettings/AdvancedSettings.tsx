import { type FC, useEffect, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import HelpTextIcon from '@kubevirt-utils/components/HelpTextIcon/HelpTextIcon';
import { FEATURE_HCO_PERSISTENT_RESERVATION } from '@kubevirt-utils/hooks/useFeatures/constants';
import { useFeatures } from '@kubevirt-utils/hooks/useFeatures/useFeatures';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { diskTypes } from '@kubevirt-utils/resources/vm/utils/disk/constants';
import { getDiskDrive } from '@kubevirt-utils/resources/vm/utils/disk/selectors';
import PopoverContentWithLightspeedButton from '@lightspeed/components/PopoverContentWithLightspeedButton/PopoverContentWithLightspeedButton';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import { Checkbox, ExpandableSection, Split, Stack, StackItem } from '@patternfly/react-core';

import type { V1DiskFormState } from '../../utils/types';
import DiskNameInput from '../DiskNameInput/DiskNameInput';
import ApplyStorageProfileSettings from '../StorageProfileSettings/ApplyStorageProfileSettings';
import { LUN_RESERVATION_FIELD, SHARABLE_FIELD } from '../utils/constants';
import { getDiskSharable, getLunReservation } from '../utils/selectors';
import AdvancedSettingsToggleContent from './AdvancedSettingsToggleContent';
import SerialNumberInput from './SerialNumberInput';

type AdvancedSettingsProps = {
  editDiskName?: string;
  olsObj: K8sResourceCommon;
  showApplyStorageProfileSettings?: boolean;
  vm: V1VirtualMachine;
};

const AdvancedSettings: FC<AdvancedSettingsProps> = ({
  editDiskName,
  olsObj,
  showApplyStorageProfileSettings,
  vm,
}) => {
  const { t } = useKubevirtTranslation();
  const {
    control,
    formState: { errors },
    setValue,
    watch,
  } = useFormContext<V1DiskFormState>();
  const disk = watch('disk');

  const diskType = getDiskDrive(disk);

  const sharable = getDiskSharable(disk);
  const lunReservation = getLunReservation(disk);

  const { featureEnabled } = useFeatures(FEATURE_HCO_PERSISTENT_RESERVATION);

  const hasSerialError = Boolean(errors?.disk?.serial);
  const hasNameError = Boolean(errors?.disk?.name);
  const hasError = hasSerialError || hasNameError;
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (hasError) setIsExpanded(true);
  }, [hasError]);

  const isLunType = diskType === diskTypes.lun;
  return (
    <ExpandableSection
      isExpanded={isExpanded}
      isIndented
      onToggle={(_event, expanded) => setIsExpanded(expanded)}
      toggleContent={<AdvancedSettingsToggleContent hasError={hasError} isExpanded={isExpanded} />}
    >
      <Stack hasGutter>
        <DiskNameInput editDiskName={editDiskName} vm={vm} />
        {showApplyStorageProfileSettings && <ApplyStorageProfileSettings />}
        <StackItem>
          <Split hasGutter>
            <Controller
              control={control}
              name={SHARABLE_FIELD}
              render={({ field: { onChange, value } }) => (
                <Checkbox
                  id="sharable-disk"
                  isChecked={value || isLunType}
                  isDisabled={lunReservation || isLunType}
                  label={t('Share this disk between multiple VirtualMachines')}
                  onChange={(_event, checked) => onChange(checked)}
                />
              )}
            />
            <HelpTextIcon
              bodyContent={(hide) => (
                <PopoverContentWithLightspeedButton
                  content={t('Allows concurrent access by multiple VirtualMachines')}
                  hide={hide}
                  obj={olsObj}
                  promptType={OLSPromptType.SHARE_THIS_DISK_BETWEEN_MULTI_VMS}
                />
              )}
            />
          </Split>
        </StackItem>
        <StackItem>
          <Split hasGutter>
            <Checkbox
              id="lun-reservation"
              isChecked={disk?.lun?.reservation}
              isDisabled={sharable || !isLunType || !featureEnabled}
              label={t('Set SCSI reservation for disk')}
              onChange={(_event, checked) => setValue(LUN_RESERVATION_FIELD, checked)}
            />
            <HelpTextIcon
              bodyContent={(hide) => (
                <PopoverContentWithLightspeedButton
                  content={t(
                    'The disk must be attached to the VirtualMachine as a SCSI LUN for this option to work. It should only be used for cluster-aware applications',
                  )}
                  hide={hide}
                  obj={olsObj}
                  promptType={OLSPromptType.SET_SCSI_RESERVATION_FOR_DISK}
                />
              )}
            />
          </Split>
        </StackItem>
        <StackItem>
          <SerialNumberInput editDiskName={editDiskName} vm={vm} />
        </StackItem>
      </Stack>
    </ExpandableSection>
  );
};

export default AdvancedSettings;
