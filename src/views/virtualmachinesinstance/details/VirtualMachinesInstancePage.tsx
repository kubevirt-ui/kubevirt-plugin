import type { FC } from 'react';
import { useMemo } from 'react';

import type { V1VirtualMachineInstance } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { default as useHideYamlTab } from '@kubevirt-utils/hooks/useHideYamlTab/useHideYamlTab';
import { removeYamlTabs } from '@kubevirt-utils/hooks/useHideYamlTab/utils';
import { HorizontalNav, useK8sWatchResource } from '@openshift-console/dynamic-plugin-sdk';

import useVirtualMachinesInstanceTabs from './hooks/useVirtualMachinesInstanceTabs';
import VirtualMachinesInstancePageHeader from './VirtualMachinesInstancePageHeader';

type VirtualMachinesInstanceDetailsProps = {
  kind: string;
  name: string;
  namespace: string;
};

const VirtualMachinesInstanceDetails: FC<VirtualMachinesInstanceDetailsProps> = ({
  kind,
  name,
  namespace,
}) => {
  const [vmi] = useK8sWatchResource<V1VirtualMachineInstance>({
    kind,
    name,
    namespace,
  });

  const tabs = useVirtualMachinesInstanceTabs();
  const { hideYamlTab } = useHideYamlTab();
  const filteredTabs = useMemo(() => removeYamlTabs(tabs, hideYamlTab), [tabs, hideYamlTab]);

  return (
    <>
      <VirtualMachinesInstancePageHeader vmi={vmi} />
      <HorizontalNav pages={filteredTabs} resource={vmi} />
    </>
  );
};

export default VirtualMachinesInstanceDetails;
