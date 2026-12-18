import { type FC } from 'react';

import { type V1beta1DataSource } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { type V1beta1VirtualMachineClusterPreference } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import ArchitectureLabel from '@kubevirt-utils/components/ArchitectureLabel/ArchitectureLabel';
import TemplateCPUMemoryDisplay from '@kubevirt-utils/components/TemplateCPUMemoryDisplay/TemplateCPUMemoryDisplay';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getAnnotation, getName, getUID } from '@kubevirt-utils/resources/shared/metadata';
import { getTemplateBootSourceType } from '@kubevirt-utils/resources/template/hooks/useVmTemplateSource/utils';
import { ANNOTATIONS } from '@kubevirt-utils/resources/template/utils/annotations';
import { getTemplateCategoryDisplay } from '@kubevirt-utils/resources/template/utils/getTemplateCategoryDisplay';
import { getTemplateName } from '@kubevirt-utils/resources/template/utils/selectors';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';
import { getVMBootSourceLabel } from '@kubevirt-utils/resources/vm/utils/source';
import { ARCHITECTURE_ID, getArchitecture } from '@kubevirt-utils/utils/architecture';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { Content, ContentVariants, Flex, FlexItem, Label } from '@patternfly/react-core';
import { Tr } from '@patternfly/react-table';
import { getTemplateOSIcon } from '@virtualmachines/wizard/utils/os-icons/os-icons';

import TemplateRowAvailableSource from '../TemplateRowAvailableSource/TemplateRowAvailableSource';
import TemplatesTableRowCell from './TemplatesTableRowCell';

type TemplatesTableRowProps = {
  activeColumnIDs: string[];
  availableDatasources: Record<string, V1beta1DataSource>;
  availableTemplatesUID: Set<string>;
  clusterPreference: null | V1beta1VirtualMachineClusterPreference;
  onSelectTemplate: (template: Template) => void;
  selectedTemplate?: Template;
  template: Template;
};

const TemplatesTableRow: FC<TemplatesTableRowProps> = ({
  activeColumnIDs,
  availableDatasources,
  availableTemplatesUID,
  clusterPreference,
  onSelectTemplate,
  selectedTemplate,
  template,
}) => {
  const { t } = useKubevirtTranslation();
  const templateName = getName(template);
  const displayName = getAnnotation(template, ANNOTATIONS.displayName);
  const selectedUID = getUID(selectedTemplate);
  const rowUID = getUID(template);
  const isRowSelected = !!selectedUID && selectedUID === rowUID;

  // Boot source calculation
  const bootSource = getTemplateBootSourceType(template);
  const sourceRef = bootSource?.source?.sourceRef;
  const dataSource =
    sourceRef?.namespace && sourceRef?.name
      ? availableDatasources[`${sourceRef.namespace}-${sourceRef.name}`]
      : undefined;

  return (
    <Tr
      data-test={`template-row-${templateName}`}
      isClickable
      isRowSelected={isRowSelected}
      isSelectable
      onClick={() => onSelectTemplate(template)}
    >
      <TemplatesTableRowCell activeColumnIDs={activeColumnIDs} id="name" width={35}>
        <Flex alignItems={{ default: 'alignItemsCenter' }} columnGap={{ default: 'columnGapXs' }}>
          <img
            alt="os-icon"
            className="vm-catalog-row-icon"
            src={getTemplateOSIcon(template, clusterPreference)}
          />
          <FlexItem>
            <Content component={ContentVariants.small}>{getTemplateName(template)}</Content>
          </FlexItem>
          {!isEmpty(displayName) && (
            <Label isCompact variant="outline">
              {templateName}
            </Label>
          )}
        </Flex>
      </TemplatesTableRowCell>
      <TemplatesTableRowCell activeColumnIDs={activeColumnIDs} id={ARCHITECTURE_ID} width={10}>
        <span data-test={`template-arch-${templateName}`}>
          <ArchitectureLabel architecture={getArchitecture(template)} />
        </span>
      </TemplatesTableRowCell>
      <TemplatesTableRowCell activeColumnIDs={activeColumnIDs} id="category" width={15}>
        <span data-test={`template-category-${templateName}`}>
          {getTemplateCategoryDisplay(template, t)}
        </span>
      </TemplatesTableRowCell>
      <TemplatesTableRowCell activeColumnIDs={activeColumnIDs} id="source">
        <TemplateRowAvailableSource
          isBootSourceAvailable={availableTemplatesUID.has(getUID(template))}
          source={getVMBootSourceLabel(bootSource?.type, dataSource)}
        />
      </TemplatesTableRowCell>
      <TemplatesTableRowCell activeColumnIDs={activeColumnIDs} id="cpu-memory" width={20}>
        <span data-test={`template-cpu-memory-${templateName}`}>
          <TemplateCPUMemoryDisplay template={template} />
        </span>
      </TemplatesTableRowCell>
    </Tr>
  );
};

export default TemplatesTableRow;
