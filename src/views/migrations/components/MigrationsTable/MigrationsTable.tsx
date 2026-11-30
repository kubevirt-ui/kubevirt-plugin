import { type FC, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { type UseMigrationCardDataAndFiltersValues } from 'src/views/migrations/components/MigrationsTable/hooks/useMigrationCardData';
import { useMigrationsTableBulkSelection } from 'src/views/migrations/components/MigrationsTable/hooks/useMigrationsTableBulkSelection';

import { NodeModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import KubevirtTable from '@kubevirt-utils/components/KubevirtTable/KubevirtTable';
import { buildColumnLayout } from '@kubevirt-utils/components/KubevirtTable/utils';
import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useKubevirtTableColumns from '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtTableColumns';
import usePaginationWithFilters from '@kubevirt-utils/hooks/usePagination/usePaginationWithFilters';
import { isAllNamespaces, isEmpty } from '@kubevirt-utils/utils/utils';
import { type K8sVerb, ListPageBody, useAccessReview } from '@openshift-console/dynamic-plugin-sdk';

import MigrationsBulkRerunButton from './components/MigrationsBulkRerunButton';
import MigrationsBulkSelect from './components/MigrationsBulkSelect';
import MigrationsTableToolbar from './components/MigrationsTableToolbar';
import { getMigrationsTableColumns, getMigrationsTableRowId } from './migrationsTableDefinition';
import { COLUMN_MANAGEMENT_ID_MIGRATIONS, MIGRATION_COLUMN_KEYS } from './utils/constants';

import '@kubevirt-utils/styles/list-managment-group.scss';

type MigrationTableProps = {
  tableData: UseMigrationCardDataAndFiltersValues;
};

const MigrationTable: FC<MigrationTableProps> = ({ tableData }) => {
  const { t } = useKubevirtTranslation();
  const activeNamespace = useActiveNamespace();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    clearAllFilters,
    filterDefinitions,
    filters,
    loaded,
    loadErrors,
    migrationsTableFilteredData,
    migrationsTableUnfilteredData,
    onSetFilters,
  } = tableData || {};

  const [canGetNode] = useAccessReview({
    resource: NodeModel.plural,
    verb: 'get' as K8sVerb,
  });

  const showNamespaceColumn = isAllNamespaces(activeNamespace);
  const columns = useMemo(
    () => getMigrationsTableColumns(t, showNamespaceColumn, canGetNode),
    [t, showNamespaceColumn, canGetNode],
  );

  const { activeColumnKeys, loaded: loadedColumns } = useKubevirtTableColumns({
    columnManagementID: COLUMN_MANAGEMENT_ID_MIGRATIONS,
    columns,
  });

  const { selectedMigrationsCurrent, setSelectedMigrations, sortedMigrations } =
    useMigrationsTableBulkSelection({
      activeColumnKeys,
      columns,
      filteredMigrations: migrationsTableFilteredData ?? [],
      searchParams,
      setSearchParams,
    });

  const {
    handleFilterChange: handleSetFilters,
    handlePerPageSelect,
    handleSetPage,
    pagination,
  } = usePaginationWithFilters(migrationsTableFilteredData?.length ?? 0, onSetFilters);

  const columnLayout = useMemo(
    () =>
      buildColumnLayout(
        columns,
        activeColumnKeys,
        COLUMN_MANAGEMENT_ID_MIGRATIONS,
        t('VirtualMachineInstanceMigration'),
      ),
    [columns, activeColumnKeys, t],
  );

  const isLoaded = loaded && loadedColumns;
  const hasMigrations = !isEmpty(migrationsTableFilteredData);

  return (
    <ListPageBody>
      <MigrationsTableToolbar
        clearAllFilters={clearAllFilters}
        columnLayout={columnLayout}
        filterDefinitions={filterDefinitions}
        filters={filters}
        handleSetFilters={handleSetFilters}
        hasMigrations={hasMigrations}
        isLoaded={isLoaded}
        itemCount={migrationsTableFilteredData?.length ?? 0}
        loaded={isLoaded}
        migrationsTableUnfilteredData={migrationsTableUnfilteredData}
        onPerPageSelect={handlePerPageSelect}
        onSetPage={handleSetPage}
        pagination={pagination}
        toolbarAfterSearchContent={
          hasMigrations ? (
            <MigrationsBulkRerunButton
              onRerunComplete={() => setSelectedMigrations([])}
              selectedMigrations={selectedMigrationsCurrent}
            />
          ) : undefined
        }
        toolbarStartContent={
          hasMigrations ? (
            <MigrationsBulkSelect
              filteredMigrations={sortedMigrations}
              pagination={pagination}
              selectedMigrations={selectedMigrationsCurrent}
              setSelectedMigrations={setSelectedMigrations}
            />
          ) : undefined
        }
      />
      <KubevirtTable
        activeColumnKeys={activeColumnKeys}
        ariaLabel={t('Migrations table')}
        columns={columns}
        data={migrationsTableFilteredData ?? []}
        dataTest="migrations-table"
        getRowId={getMigrationsTableRowId}
        initialSortDirection="desc"
        initialSortKey={MIGRATION_COLUMN_KEYS.CREATED}
        loaded={isLoaded}
        loadError={loadErrors}
        noDataMsg={t('No migrations found')}
        onSelect={setSelectedMigrations}
        pagination={pagination}
        persistSortInUrl
        selectable
        selectedItems={selectedMigrationsCurrent}
        showSelectAllCheckbox={false}
        unfilteredData={migrationsTableUnfilteredData}
      />
    </ListPageBody>
  );
};

export default MigrationTable;
