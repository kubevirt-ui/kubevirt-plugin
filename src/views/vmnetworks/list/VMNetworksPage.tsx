import { type FC } from 'react';
import { useLocation, useNavigate } from 'react-router';

import HelpTextIcon from '@kubevirt-utils/components/HelpTextIcon/HelpTextIcon';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { NetworkAttachmentDefinitionModel } from '@kubevirt-utils/models';
import PopoverContentWithLightspeedButton from '@lightspeed/components/PopoverContentWithLightspeedButton/PopoverContentWithLightspeedButton';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import { DocumentTitle, ListPageHeader } from '@openshift-console/dynamic-plugin-sdk';
import { Button, PopoverPosition, Stack, Tab, Tabs, TabTitleText } from '@patternfly/react-core';

import CreateNetworkButton from './components/CreateNetworkButton';
import { NADS_LIST_PATH, PATH_BY_TAB_INDEX, TAB_INDEX_BY_PATH, TAB_INDEXES } from './constants';
import VMNetworkList from './VMNetworkList';
import VMNetworkOtherTypesList from './VMNetworkOtherTypesList';

const VMNetworksPage: FC = () => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const locationTabKey = TAB_INDEX_BY_PATH[location?.pathname] as number | undefined;

  const pageTitle = t('Virtual machine networks');

  return (
    <>
      <DocumentTitle>{pageTitle}</DocumentTitle>
      <ListPageHeader title={pageTitle}>
        <CreateNetworkButton />
      </ListPageHeader>
      <Tabs
        activeKey={locationTabKey}
        onSelect={(_event, tabIndex: number | string) =>
          navigate(PATH_BY_TAB_INDEX[tabIndex] as string)
        }
        unmountOnExit
        usePageInsets
      >
        <Tab
          eventKey={TAB_INDEXES.OVN_LOCALNET}
          title={<TabTitleText>{t('OVN localnet')}</TabTitleText>}
        >
          <VMNetworkList />
        </Tab>
        <Tab
          eventKey={TAB_INDEXES.OTHER_VM_NETWORK_TYPES}
          title={
            <>
              <TabTitleText className="pf-v6-u-mr-sm">{t('Other VM network types')}</TabTitleText>
              <HelpTextIcon
                bodyContent={(hide) => (
                  <PopoverContentWithLightspeedButton
                    content={
                      <Stack hasGutter>
                        <p>
                          {t(
                            'This list only shows network definitions that are compatible with virtual machines. To view the complete list of all available networks, refer to the full NetworkAttachmentDefinition list.',
                          )}
                        </p>
                        <Button
                          isInline
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(NADS_LIST_PATH);
                          }}
                          variant="link"
                        >
                          {NetworkAttachmentDefinitionModel.kind}
                        </Button>
                      </Stack>
                    }
                    hide={hide}
                    promptType={OLSPromptType.VM_NETWORK_TYPES}
                  />
                )}
                headerContent={t('Only VM-compatible networks displayed')}
                position={PopoverPosition.right}
              />
            </>
          }
        >
          <VMNetworkOtherTypesList />
        </Tab>
      </Tabs>
    </>
  );
};

export default VMNetworksPage;
