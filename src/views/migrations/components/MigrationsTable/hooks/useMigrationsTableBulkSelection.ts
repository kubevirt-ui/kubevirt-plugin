import { useEffect, useMemo, useState } from 'react';
import { type URLSearchParamsInit } from 'react-router';

import { getActiveColumns } from '@kubevirt-utils/components/KubevirtTable/utils/getActiveColumns';
import { type ColumnConfig } from '@kubevirt-utils/hooks/useDataViewTableSort/types';
import { useDataViewTableSort } from '@kubevirt-utils/hooks/useDataViewTableSort/useDataViewTableSort';

import { getMigrationsTableRowId } from '../migrationsTableDefinition';

import { MIGRATION_COLUMN_KEYS } from '../utils/constants';
import { type MigrationTableDataLayout } from '../utils/utils';

type UseMigrationsTableBulkSelectionParams = {
  activeColumnKeys?: string[];
  columns: ColumnConfig<MigrationTableDataLayout>[];
  filteredMigrations: MigrationTableDataLayout[];
  searchParams: URLSearchParams;
  setSearchParams: (
    nextInit: URLSearchParamsInit | ((prev: URLSearchParams) => URLSearchParamsInit),
  ) => void;
};

export const useMigrationsTableBulkSelection = ({
  activeColumnKeys,
  columns,
  filteredMigrations,
  searchParams,
  setSearchParams,
}: UseMigrationsTableBulkSelectionParams): {
  selectedMigrations: MigrationTableDataLayout[];
  selectedMigrationsCurrent: MigrationTableDataLayout[];
  setSelectedMigrations: (migrations: MigrationTableDataLayout[]) => void;
  sortedMigrations: MigrationTableDataLayout[];
} => {
  const [selectedMigrations, setSelectedMigrations] = useState<MigrationTableDataLayout[]>([]);

  const activeColumns = useMemo(
    () => getActiveColumns(columns, activeColumnKeys),
    [columns, activeColumnKeys],
  );

  const { sortedData: sortedMigrations } = useDataViewTableSort(
    filteredMigrations,
    activeColumns,
    MIGRATION_COLUMN_KEYS.CREATED,
    'desc',
    undefined,
    searchParams,
    setSearchParams,
  );

  const selectedMigrationsCurrent = useMemo(() => {
    if (!sortedMigrations.length || !selectedMigrations.length) {
      return selectedMigrations;
    }
    const rowById = new Map(
      sortedMigrations.map((row) => [getMigrationsTableRowId(row), row] as const),
    );
    return selectedMigrations
      .map((row) => rowById.get(getMigrationsTableRowId(row)))
      .filter((row): row is MigrationTableDataLayout => row !== undefined);
  }, [sortedMigrations, selectedMigrations]);

  useEffect(() => {
    if (!selectedMigrations.length) {
      return;
    }
    const stale =
      selectedMigrationsCurrent.length !== selectedMigrations.length ||
      selectedMigrationsCurrent.some((row, index) => row !== selectedMigrations[index]);
    if (stale) {
      setSelectedMigrations(selectedMigrationsCurrent);
    }
  }, [selectedMigrations, selectedMigrationsCurrent]);

  return {
    selectedMigrations,
    selectedMigrationsCurrent,
    setSelectedMigrations,
    sortedMigrations,
  };
};
