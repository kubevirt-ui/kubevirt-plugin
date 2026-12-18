import type { FC } from 'react';
import { useMemo } from 'react';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import KubevirtFilterToolbar from '@kubevirt-utils/components/KubevirtFilterToolbar/KubevirtFilterToolbar';
import KubevirtTable from '@kubevirt-utils/components/KubevirtTable/KubevirtTable';
import useKubevirtDataViewFilters from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/useKubevirtDataViewFilters';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getNetworkInterfaceRowData } from '@kubevirt-utils/resources/vm/utils/network/rowData';
import { hasAutoAttachedPodNetwork } from '@kubevirt-utils/resources/vm/utils/network/selectors';
import {
  getInterfaces,
  getNetworks,
} from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import AutoAttachedNetworkEmptyState from '@virtualmachines/details/tabs/configuration/network/components/list/AutoAttachedNetworkEmptyState';

import useNetworkFilters from './useNetworkFilters';
import type { WizardNetworkCallbacks } from './wizardNetworkInterfaceDefinition';
import { getWizardNetworkColumns, getWizardNetworkRowId } from './wizardNetworkInterfaceDefinition';

type NetworkInterfaceListProps = {
  onUpdateVM?: (updateVM: V1VirtualMachine) => Promise<void>;
  vm: V1VirtualMachine;
};

const NetworkInterfaceList: FC<NetworkInterfaceListProps> = ({ onUpdateVM, vm }) => {
  const { t } = useKubevirtTranslation();
  const networks = getNetworks(vm);
  const interfaces = getInterfaces(vm);
  const filterDefinitions = useNetworkFilters();

  const autoattachPodInterface = hasAutoAttachedPodNetwork(vm);
  const networkInterfacesData = getNetworkInterfaceRowData(networks, interfaces);

  const { clearAllFilters, filteredData, filters, onSetFilters } = useKubevirtDataViewFilters({
    data: networkInterfacesData,
    filterDefinitions,
    hideLabelFilter: true,
  });

  const columns = useMemo(() => getWizardNetworkColumns(t), [t]);
  const callbacks: WizardNetworkCallbacks = useMemo(() => ({ onUpdateVM, vm }), [onUpdateVM, vm]);

  return (
    <>
      <KubevirtFilterToolbar
        clearAllFilters={clearAllFilters}
        data={networkInterfacesData}
        filterDefinitions={filterDefinitions}
        filters={filters}
        hideLabelFilter
        loaded
        onSetFilters={onSetFilters}
      />
      <KubevirtTable
        ariaLabel={t('Wizard network interfaces table')}
        callbacks={callbacks}
        columns={columns}
        data={filteredData}
        dataTest="wizard-network-interfaces-table"
        fixedLayout
        getRowId={getWizardNetworkRowId}
        initialSortKey="name"
        loaded={true}
        noDataMsg={<AutoAttachedNetworkEmptyState isAutoAttached={autoattachPodInterface} />}
        unfilteredData={networkInterfacesData}
      />
    </>
  );
};

export default NetworkInterfaceList;
