import type { FC } from 'react';
import { useMemo } from 'react';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import MultiSelectTypeahead from '@kubevirt-utils/components/MultiSelectTypeahead/MultiSelectTypeahead';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { labelParser } from '@kubevirt-utils/utils/labelUtils';
import { FormGroup } from '@patternfly/react-core';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';

import { useAdvancedSearchField } from '../store/useAdvancedSearchStore';

type LabelsFieldProps = {
  vms: V1VirtualMachine[];
};

const LabelsField: FC<LabelsFieldProps> = ({ vms }) => {
  const { t } = useKubevirtTranslation();
  const { setValue, value } = useAdvancedSearchField(VirtualMachineRowFilterType.Labels);
  const { value: labelInputValue } = useAdvancedSearchField('labelInputText');

  const allLabels = useMemo(() => Array.from(labelParser(vms)), [vms]);

  return (
    <FormGroup label={t('Labels')}>
      <MultiSelectTypeahead
        allResourceNames={allLabels}
        initialInputValue={labelInputValue}
        selectedResourceNames={value}
        selectPlaceholder={t('Add label')}
        setSelectedResourceNames={setValue}
      />
    </FormGroup>
  );
};

export default LabelsField;
