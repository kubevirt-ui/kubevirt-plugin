import type { FC } from 'react';
import { useMemo } from 'react';

import { NetworkAttachmentDefinitionModelGroupVersionKind } from '@kubevirt-ui-ext/kubevirt-api/console';
import MultiSelectTypeahead from '@kubevirt-utils/components/MultiSelectTypeahead/MultiSelectTypeahead';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import type { NetworkAttachmentDefinitionKind } from '@kubevirt-utils/resources/nad/types';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { useK8sWatchResource } from '@openshift-console/dynamic-plugin-sdk';
import { FormGroup } from '@patternfly/react-core';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';

import { useAdvancedSearchField } from '../store/useAdvancedSearchStore';

const NetworkAttachmentDefinitionsField: FC = () => {
  const { t } = useKubevirtTranslation();
  const { setValue, value } = useAdvancedSearchField(VirtualMachineRowFilterType.NAD);

  const [allNetworkAttachmentDefinitions] = useK8sWatchResource<NetworkAttachmentDefinitionKind[]>({
    groupVersionKind: NetworkAttachmentDefinitionModelGroupVersionKind,
    isList: true,
  });

  const allOptions = useMemo(() => {
    return allNetworkAttachmentDefinitions?.map((nad) => `${getNamespace(nad)}/${getName(nad)}`);
  }, [allNetworkAttachmentDefinitions]);

  const placeholder = t('Find by name');

  return (
    <FormGroup label={t('NetworkAttachmentDefinitions')}>
      <MultiSelectTypeahead
        allResourceNames={allOptions}
        data-test="adv-search-vm-nad"
        emptyValuePlaceholder={placeholder}
        selectedResourceNames={value}
        selectPlaceholder={placeholder}
        setSelectedResourceNames={setValue}
      />
    </FormGroup>
  );
};

export default NetworkAttachmentDefinitionsField;
