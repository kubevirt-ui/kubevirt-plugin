import { type FC } from 'react';

import KubevirtTableBulkSelect from '@kubevirt-utils/components/KubevirtTable/components/KubevirtTableBulkSelect';
import { type PaginationState } from '@kubevirt-utils/hooks/usePagination/utils/types';

import { getMigrationsTableRowId } from '../migrationsTableDefinition';

import { type MigrationTableDataLayout } from '../utils/utils';

type MigrationsBulkSelectProps = {
  filteredMigrations: MigrationTableDataLayout[];
  pagination: PaginationState;
  selectedMigrations: MigrationTableDataLayout[];
  setSelectedMigrations: (migrations: MigrationTableDataLayout[]) => void;
};

const MigrationsBulkSelect: FC<MigrationsBulkSelectProps> = ({
  filteredMigrations,
  pagination,
  selectedMigrations,
  setSelectedMigrations,
}) => (
  <KubevirtTableBulkSelect
    data-test="migrations-bulk-select"
    filteredItems={filteredMigrations}
    getItemId={getMigrationsTableRowId}
    pagination={pagination}
    selectedItems={selectedMigrations}
    setSelectedItems={setSelectedMigrations}
  />
);

export default MigrationsBulkSelect;
