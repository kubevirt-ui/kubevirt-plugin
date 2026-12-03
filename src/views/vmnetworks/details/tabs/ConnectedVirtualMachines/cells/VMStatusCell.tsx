import type { FC } from 'react';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { getVMStatus } from '@kubevirt-utils/resources/shared/vmAndDataSources';
import { NO_DATA_DASH } from '@kubevirt-utils/resources/vm/utils/constants';

type VMStatusCellProps = {
  row: V1VirtualMachine;
};

const VMStatusCell: FC<VMStatusCellProps> = ({ row }) => {
  const status = getVMStatus(row);

  return <span data-test={`vm-status-${getName(row)}`}>{status ?? NO_DATA_DASH}</span>;
};

export default VMStatusCell;
