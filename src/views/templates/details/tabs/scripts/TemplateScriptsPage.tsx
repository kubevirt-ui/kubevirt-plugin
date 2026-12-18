import type { FC } from 'react';
import { useCallback } from 'react';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { CloudInitDescription } from '@kubevirt-utils/components/CloudinitDescription/CloudInitDescription';
import CloudinitModal from '@kubevirt-utils/components/CloudinitModal/CloudinitModal';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import SidebarEditor from '@kubevirt-utils/components/SidebarEditor/SidebarEditor';
import { default as useHideYamlTab } from '@kubevirt-utils/hooks/useHideYamlTab/useHideYamlTab';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  replaceTemplateVM,
  updateTemplate,
} from '@kubevirt-utils/resources/template/utils/helpers';
import { getTemplateVirtualMachineObject } from '@kubevirt-utils/resources/template/utils/selectors';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';
import {
  Button,
  ButtonVariant,
  DescriptionList,
  Divider,
  Flex,
  FlexItem,
  PageSection,
  Title,
} from '@patternfly/react-core';
import { PencilAltIcon } from '@patternfly/react-icons';

import useEditTemplateAccessReview from '../../hooks/useIsTemplateEditable';
import SSHKey from './components/SSHKey/SSHKey';
import SysPrepItem from './components/SysPrepItem/SysPrepItem';

import './template-scripts-tab.scss';

type TemplateScriptsPageProps = {
  obj: Template;
};

const TemplateScriptsPage: FC<TemplateScriptsPageProps> = ({ obj: template }) => {
  const { t } = useKubevirtTranslation();
  const { isTemplateEditable } = useEditTemplateAccessReview(template);
  const vm = getTemplateVirtualMachineObject(template);
  const { hideYamlTab } = useHideYamlTab();

  const { createModal } = useModal();

  const onUpdate = useCallback(
    async (updatedVM: V1VirtualMachine) => {
      await updateTemplate(replaceTemplateVM(template, updatedVM));
    },
    [template],
  );

  return (
    <PageSection>
      <SidebarEditor<Template> onResourceUpdate={updateTemplate} resource={template}>
        <DescriptionList className="template-scripts-tab__description-list">
          <DescriptionItem
            descriptionData={<CloudInitDescription vm={vm} />}
            descriptionHeader={
              <Flex className="vm-description-item__title">
                <FlexItem>
                  <Title headingLevel="h2">{t('Cloud-init')}</Title>
                </FlexItem>
                <FlexItem>
                  <Button
                    icon={<PencilAltIcon />}
                    iconPosition="end"
                    isDisabled={!isTemplateEditable}
                    isInline
                    onClick={() =>
                      createModal(({ isOpen, onClose }) => (
                        <CloudinitModal
                          hideYAMLEditor={hideYamlTab}
                          isOpen={isOpen}
                          onClose={onClose}
                          onSubmit={onUpdate}
                          vm={vm}
                        />
                      ))
                    }
                    type="button"
                    variant={ButtonVariant.link}
                  >
                    {t('Edit')}
                  </Button>
                </FlexItem>
              </Flex>
            }
          />
          <Divider />
          <SSHKey template={template} />
          <Divider />
          <SysPrepItem template={template} />
        </DescriptionList>
      </SidebarEditor>
    </PageSection>
  );
};

export default TemplateScriptsPage;
