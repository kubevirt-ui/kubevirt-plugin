import type { FC } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import HelpTextIcon from '@kubevirt-utils/components/HelpTextIcon/HelpTextIcon';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getBootDisk } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import PopoverContentWithLightspeedButton from '@lightspeed/components/PopoverContentWithLightspeedButton/PopoverContentWithLightspeedButton';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import {
  Alert,
  AlertVariant,
  Checkbox,
  FormGroup,
  PopoverPosition,
  Split,
  Stack,
} from '@patternfly/react-core';

import type { V1DiskFormState } from '../../utils/types';
import { IS_BOOT_SOURCE_FIELD } from '../utils/constants';

import './BootSourceCheckbox.scss';

type BootSourceCheckboxProps = {
  editDiskName?: string;
  isDisabled?: boolean;
  vm: V1VirtualMachine;
};

const BootSourceCheckbox: FC<BootSourceCheckboxProps> = ({ editDiskName, isDisabled, vm }) => {
  const initialBootDiskName = getBootDisk(vm)?.name;

  const isInitialBootDisk = initialBootDiskName === editDiskName;

  const { t } = useKubevirtTranslation();
  const { control, watch } = useFormContext<V1DiskFormState>();
  const isBootSource = watch(IS_BOOT_SOURCE_FIELD);
  const showOverrideAlert = !isDisabled && isBootSource && !isInitialBootDisk;

  return (
    <FormGroup fieldId="enable-bootsource">
      <Stack hasGutter>
        <Split className="enable-bootsource-checkbox" hasGutter>
          <Controller
            control={control}
            name={IS_BOOT_SOURCE_FIELD}
            render={({ field: { onChange, value } }) => (
              <Checkbox
                id="enable-bootsource"
                isChecked={value}
                isDisabled={isDisabled}
                label={t('Use this disk as a boot source')}
                onChange={onChange}
              />
            )}
          />
          <HelpTextIcon
            bodyContent={(hide) => (
              <PopoverContentWithLightspeedButton
                content={t(
                  'Only one disk can be bootable at a time, this option is disabled if the VirtualMachine is running or if this disk is the current boot source',
                )}
                hide={hide}
                obj={vm}
                promptType={OLSPromptType.USE_DISK_AS_BOOT_SOURCE}
              />
            )}
            position={PopoverPosition.right}
          />
        </Split>
        {showOverrideAlert && (
          <Alert isInline title={t('Warning')} variant={AlertVariant.warning}>
            {t(
              'Only one disk can be bootable at a time. The bootable flag will be removed from "{{initialBootDiskName}}" and placed on this disk.',
              { initialBootDiskName },
            )}
          </Alert>
        )}
      </Stack>
    </FormGroup>
  );
};

export default BootSourceCheckbox;
