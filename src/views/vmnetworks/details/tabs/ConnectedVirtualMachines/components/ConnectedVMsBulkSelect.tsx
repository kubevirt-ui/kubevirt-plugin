import { type FC } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import KubevirtTableBulkSelect from '@kubevirt-utils/components/KubevirtTable/components/KubevirtTableBulkSelect';
import { getK8sSelectionId } from '@kubevirt-utils/components/KubevirtTable/utils';
import { type PaginationState } from '@kubevirt-utils/hooks/usePagination/utils/types';

type ConnectedVMsBulkSelectProps = {
  filteredVMs: V1VirtualMachine[];
  pagination: PaginationState;
  selectedVMs: V1VirtualMachine[];
  setSelectedVMs: (vms: V1VirtualMachine[]) => void;
};

const ConnectedVMsBulkSelect: FC<ConnectedVMsBulkSelectProps> = ({
  filteredVMs,
  pagination,
  selectedVMs,
  setSelectedVMs,
}) => (
  <KubevirtTableBulkSelect
    filteredItems={filteredVMs}
    getItemId={getK8sSelectionId}
    pagination={pagination}
    selectedItems={selectedVMs}
    setSelectedItems={setSelectedVMs}
  />
);

export default ConnectedVMsBulkSelect;
