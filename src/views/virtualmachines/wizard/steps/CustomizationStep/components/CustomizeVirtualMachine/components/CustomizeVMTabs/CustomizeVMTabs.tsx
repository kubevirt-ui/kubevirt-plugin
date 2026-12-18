import { type FC, useEffect, useMemo, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';

import { default as useCloudIdentityProvider } from '@kubevirt-utils/components/CloudIdentity/hooks/useProvider';
import ConfigurationSearch from '@kubevirt-utils/components/ConfigurationSearch/ConfigurationSearch';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import { COLON, HASH } from '@kubevirt-utils/constants/constants';
import { VirtualMachineDetailsTab } from '@kubevirt-utils/constants/tabs-constants';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { PageSection, Tab, Tabs, TabTitleText } from '@patternfly/react-core';
import { getSearchItems } from '@virtualmachines/details/tabs/configuration/utils/search';
import { useVMWizardForm } from '@virtualmachines/wizard/form/VMWizardFormProvider';
import { useWizardVMDraft } from '@virtualmachines/wizard/hooks/useWizardVMDraft';

import { getTabs } from './utils/constants';
import { getActiveTabFromLocation, getWizardSearchUrlPath } from './utils/utils';

import './CustomizeVMTabs.scss';

const CustomizeVMTabs: FC = () => {
  const { t } = useKubevirtTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { control } = useVMWizardForm();
  const cluster = useWatch({ control, name: 'deployment.cluster' });
  const cloudIdentityProvider = useCloudIdentityProvider(cluster);
  const appliedHashRef = useRef<string | null>(null);
  const [activeTabKey, setActiveTabKey] = useState<number | string>(
    VirtualMachineDetailsTab.Details,
  );

  const { vmDraft: vm } = useWizardVMDraft();
  const tabs = useMemo(() => getTabs(t), [t]);

  const searchItems = useMemo(
    () => (vm ? getSearchItems(vm, cloudIdentityProvider) : []),
    [cloudIdentityProvider, vm],
  );

  useEffect(() => {
    const { hash } = location;
    if (!hash) {
      appliedHashRef.current = null;
      return;
    }

    if (appliedHashRef.current === hash) {
      return;
    }

    const targetTab = getActiveTabFromLocation(location, searchItems, tabs);
    if (!targetTab) {
      return;
    }

    setActiveTabKey(targetTab);
    appliedHashRef.current = hash;
  }, [location, searchItems, tabs]);

  // Strip the hash only when the elementId in #tab:elementId is not present
  // This is for navigation to the tab without highlighting a section
  useEffect(() => {
    const { hash, pathname, search } = location;
    const activeTabHash = `${HASH}${activeTabKey}`;
    const isActiveTabHashWithoutElementId =
      hash === activeTabHash || hash === `${activeTabHash}${COLON}`;

    if (isActiveTabHashWithoutElementId) {
      navigate(`${pathname}${search}`, { replace: true });
    }
  }, [activeTabKey, location, navigate]);

  const onTabClick = (tabName: string): void => {
    setActiveTabKey(tabName);
    if (!location.hash) {
      return;
    }

    navigate(`${location.pathname}${location.search}`, { replace: true });
  };

  // Wait for the parent step to initialize the VM draft before rendering
  if (!vm) {
    return <Loading />;
  }

  return (
    <PageSection>
      <ConfigurationSearch createSearchURL={getWizardSearchUrlPath} searchItems={searchItems} />
      <div className="configuration-tab--body">
        <Tabs activeKey={activeTabKey}>
          {tabs.map((tab) => (
            <Tab
              className="pf-v6-u-mt-lg"
              data-test={`vm-configuration-${tab.name}`}
              eventKey={tab.name}
              key={tab.name}
              onClick={() => onTabClick(tab.name)}
              title={<TabTitleText>{tab.title}</TabTitleText>}
            >
              {activeTabKey === tab.name && <tab.Component />}
            </Tab>
          ))}
        </Tabs>
      </div>
    </PageSection>
  );
};

export default CustomizeVMTabs;
