import { type FC } from 'react';

import ActionsDropdown from '@kubevirt-utils/components/ActionsDropdown/ActionsDropdown';

import useVirtualMachineInstanceMigrationActionsProvider from './hooks/useVirtualMachineInstanceMigrationActionsProvider';
import { type MigrationTableDataLayout } from './utils/utils';

type MigrationActionsDropdownProps = {
  isKebabToggle?: boolean;
  row: MigrationTableDataLayout;
};

const MigrationActionsDropdown: FC<MigrationActionsDropdownProps> = ({ isKebabToggle, row }) => {
  const [actions] = useVirtualMachineInstanceMigrationActionsProvider(row);

  return (
    <ActionsDropdown
      actions={actions}
      id="virtual-machine-instance-migration-actions"
      isKebabToggle={isKebabToggle}
    />
  );
};

export default MigrationActionsDropdown;
