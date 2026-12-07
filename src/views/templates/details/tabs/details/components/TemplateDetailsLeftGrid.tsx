import { type FC } from 'react';

import DescriptionItemAnnotations from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemAnnotations';
import DescriptionItemCluster from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemCluster';
import DescriptionItemCreatedAt from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemCreatedAt';
import DescriptionItemDescription from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemDescription';
import DescriptionItemLabels from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemLabels';
import DescriptionItemName from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemName';
import DescriptionItemNamespace from '@kubevirt-utils/components/DescriptionItem/components/DescriptionItemNamespace';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import OwnerDetailsItem from '@kubevirt-utils/components/OwnerDetailsItem/OwnerDetailsItem';
import TemplateInstanceTypeCPUMemoryItem from '@kubevirt-utils/components/TemplateInstanceTypeCPUMemoryItem/TemplateInstanceTypeCPUMemoryItem';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getTemplateModel } from '@kubevirt-utils/resources/template/utils/helpers';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import { isTemplateWithInstanceType } from '@kubevirt-utils/resources/template/utils/templateInstanceType';
import { isVirtualMachineTemplate } from '@kubevirt-utils/resources/template/utils/types';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';
import {
  getOperatingSystemName,
  getOSLabel,
} from '@kubevirt-utils/resources/vm/utils/operation-system/operationSystem';
import { getMachineType } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import { DescriptionList } from '@patternfly/react-core';

import { type TemplateDetailsGridProps } from '../TemplateDetailsPage';

import useEditTemplateAccessReview from '../../../hooks/useIsTemplateEditable';
import BaseTemplate from './BaseTemplate';
import BootMethod from './BootMethod/BootMethod';
import CPUMemory from './CPUMemory';
import DisplayName from './DisplayName';
import TemplateCategory from './TemplateCategory';
import WorkloadProfile from './WorkloadProfile';

const TemplateDetailsLeftGrid: FC<TemplateDetailsGridProps> = ({ template }) => {
  const { t } = useKubevirtTranslation();
  const machineType = getMachineType(getTemplateVirtualMachineObject(template)) ?? NO_DATA_DASH;
  const { isTemplateEditable } = useEditTemplateAccessReview(template);
  const model = getTemplateModel(template);
  const isVMTemplate = isVirtualMachineTemplate(template);
  const hasInstanceType = isTemplateWithInstanceType(template);

  return (
    <DescriptionList>
      <DescriptionItemName model={model} resource={template} />
      <DescriptionItemCluster resource={template} />
      <DescriptionItemNamespace model={model} resource={template} />
      {isVMTemplate && <TemplateCategory editable={isTemplateEditable} template={template} />}
      <DescriptionItemLabels
        allowSystemKeys
        editable={isTemplateEditable}
        model={model}
        resource={template}
      />
      <DescriptionItemAnnotations editable={isTemplateEditable} model={model} resource={template} />
      <DisplayName editable={isTemplateEditable} template={template} />
      <DescriptionItemDescription editable={isTemplateEditable} model={model} resource={template} />
      <DescriptionItem
        descriptionData={
          getOperatingSystemName(template) ?? getOSLabel(getTemplateVirtualMachineObject(template))
        }
        descriptionHeader={t('Operating system')}
      />
      <WorkloadProfile editable={isTemplateEditable} template={template} />
      {hasInstanceType ? (
        <TemplateInstanceTypeCPUMemoryItem editable={isTemplateEditable} template={template} />
      ) : (
        <CPUMemory editable={isTemplateEditable} template={template} />
      )}
      <DescriptionItem
        bodyContent={t('The QEMU machine type.')}
        descriptionData={machineType}
        descriptionHeader={t('Machine type')}
        isPopover
        olsObj={template}
        promptType={OLSPromptType.MACHINE_TYPE}
      />
      <BootMethod editable={isTemplateEditable} template={template} />
      <BaseTemplate template={template} />
      <DescriptionItemCreatedAt model={model} resource={template} />
      <OwnerDetailsItem obj={template} />
    </DescriptionList>
  );
};

export default TemplateDetailsLeftGrid;
