import { createElement, type FC, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useLocation } from 'react-router';

import { default as useCloudIdentityProvider } from '@kubevirt-utils/components/CloudIdentity/hooks/useProvider';
import ConfigurationSearch from '@kubevirt-utils/components/ConfigurationSearch/ConfigurationSearch';
import { VirtualMachineDetailsTab } from '@kubevirt-utils/constants/tabs-constants';
import useInstanceTypesAndPreferences from '@kubevirt-utils/hooks/useInstanceTypesAndPreferences';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import useVMI from '@kubevirt-utils/resources/vm/hooks/useVMI';
import { isVMNotStopped } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { getCluster } from '@multicluster/helpers/selectors';
import { PageSection, Tab, Tabs, TabTitleText } from '@patternfly/react-core';
import { type NavPageComponentProps } from '@virtualmachines/details/utils/types';

import { createConfigurationSearchURL } from './search/utils/utils';
import { getSearchItems } from './utils/search';
import { getInnerTabFromPath, getTabs, includesConfigurationPath } from './utils/utils';

import './virtual-machine-configuration-tab.scss';

const VirtualMachineConfigurationTab: FC<NavPageComponentProps> = ({
  instanceTypeExpandedSpec,
  obj: vm,
}) => {
  const { t } = useKubevirtTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const tabs = useMemo(() => getTabs(t), [t]);

  const { vmi } = useVMI(getName(vm), getNamespace(vm), getCluster(vm), isVMNotStopped(vm));
  const cloudIdentityProvider = useCloudIdentityProvider(getCluster(vm));
  const { allInstanceTypes } = useInstanceTypesAndPreferences(getNamespace(vm), getCluster(vm));
  const [activeTabKey, setActiveTabKey] = useState<number | string>(
    VirtualMachineDetailsTab.Details,
  );

  const redirectTab = useCallback(
    (name: string) => {
      setActiveTabKey(name);
      const redirectPath = includesConfigurationPath(
        location.pathname,
        `${VirtualMachineDetailsTab.Configurations}/${name}`,
      );
      navigate(redirectPath);
    },
    [location.pathname, navigate],
  );

  useEffect(() => {
    const innerTab = getInnerTabFromPath(location.pathname, t);
    innerTab && setActiveTabKey(innerTab);
  }, [location.pathname, t]);

  const searchItems = useMemo(
    () => getSearchItems(vm, cloudIdentityProvider),
    [cloudIdentityProvider, vm],
  );

  return (
    <PageSection className="VirtualMachineConfigurationTab" hasBodyWrapper={false}>
      <ConfigurationSearch
        createSearchURL={createConfigurationSearchURL}
        searchItems={searchItems}
      />
      <div className="VirtualMachineConfigurationTab__body">
        <Tabs activeKey={activeTabKey} className="VirtualMachineConfigurationTab__tabs" isVertical>
          {tabs.map(({ Component: tabComponent, name, title }) => (
            <Tab
              className="VirtualMachineConfigurationTab__content"
              data-test={`vm-configuration-${name}`}
              eventKey={name}
              key={name}
              onClick={() => redirectTab(name)}
              title={<TabTitleText>{title}</TabTitleText>}
            >
              {activeTabKey === name &&
                createElement(tabComponent, {
                  allInstanceTypes,
                  instanceTypeVM: instanceTypeExpandedSpec,
                  vm,
                  vmi,
                })}
            </Tab>
          ))}
        </Tabs>
      </div>
    </PageSection>
  );
};

export default VirtualMachineConfigurationTab;
