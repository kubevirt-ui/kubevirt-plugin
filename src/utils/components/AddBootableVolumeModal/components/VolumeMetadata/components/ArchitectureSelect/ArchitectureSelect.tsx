import { type FC, type ReactElement } from 'react';

import FormPFSelect from '@kubevirt-utils/components/FormPFSelect/FormPFSelect';
import HelpTextIcon from '@kubevirt-utils/components/HelpTextIcon/HelpTextIcon';
import useHcoWorkloadArchitectures from '@kubevirt-utils/hooks/useHcoWorkloadArchitectures';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { ARCHITECTURE_TITLE } from '@kubevirt-utils/utils/architecture';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import PopoverContentWithLightspeedButton from '@lightspeed/components/PopoverContentWithLightspeedButton/PopoverContentWithLightspeedButton';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import { FormGroup, PopoverPosition, SelectOption } from '@patternfly/react-core';

type ArchitectureSelectProps = {
  architectures?: string[];
  cluster?: string;
  isDisabled?: boolean;
  onArchitecturesChange: (architectures: string[]) => void;
};

const ArchitectureSelect: FC<ArchitectureSelectProps> = ({
  architectures,
  cluster,
  isDisabled,
  onArchitecturesChange,
}): ReactElement | null => {
  const { t } = useKubevirtTranslation();
  const [workloadArchitectures] = useHcoWorkloadArchitectures(cluster);

  if (isEmpty(workloadArchitectures)) return null;

  return (
    <FormGroup
      label={t(ARCHITECTURE_TITLE)}
      labelHelp={
        <HelpTextIcon
          bodyContent={(hide) => (
            <PopoverContentWithLightspeedButton
              content={t(
                'The architecture type will be added as a suffix to the bootable volume name.',
              )}
              hide={hide}
              promptType={OLSPromptType.BOOTABLE_VOLUME_ARCHITECTURES}
            />
          )}
          position={PopoverPosition.right}
        />
      }
    >
      <FormPFSelect
        closeOnSelect={true}
        isDisabled={isDisabled}
        selected={architectures}
        selectedLabel={architectures?.length ? architectures.join(', ') : t('Select architecture')}
        toggleProps={{ isFullWidth: true }}
      >
        {workloadArchitectures.map((arch: string) => (
          <SelectOption
            hasCheckbox
            isSelected={architectures?.includes(arch)}
            key={arch}
            onClick={() =>
              onArchitecturesChange(
                architectures?.includes(arch)
                  ? architectures.filter((a) => a !== arch)
                  : [...(architectures ?? []), arch],
              )
            }
            value={arch}
          >
            {arch}
          </SelectOption>
        ))}
      </FormPFSelect>
    </FormGroup>
  );
};

export default ArchitectureSelect;
