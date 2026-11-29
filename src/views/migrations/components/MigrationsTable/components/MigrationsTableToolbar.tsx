import { type ComponentProps, type FC, type ReactNode } from 'react';

import KubevirtFilterToolbar from '@kubevirt-utils/components/KubevirtFilterToolbar/KubevirtFilterToolbar';
import {
  type KubevirtFilter,
  type KubevirtFilterState,
  type OnSetFilters,
} from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { paginationDefaultValues } from '@kubevirt-utils/hooks/usePagination/utils/constants';
import { type PaginationState } from '@kubevirt-utils/hooks/usePagination/utils/types';
import { type ColumnLayout } from '@openshift-console/dynamic-plugin-sdk';
import { Pagination } from '@patternfly/react-core';

import { type MigrationTableDataLayout } from '../utils/utils';

type MigrationsTableToolbarProps = {
  clearAllFilters: () => void;
  columnLayout: ColumnLayout;
  filterDefinitions?: KubevirtFilter[];
  filters: KubevirtFilterState;
  handleSetFilters: OnSetFilters;
  hasMigrations: boolean;
  isLoaded: boolean;
  itemCount: number;
  loaded: boolean;
  migrationsTableUnfilteredData?: MigrationTableDataLayout[];
  onPerPageSelect: ComponentProps<typeof Pagination>['onPerPageSelect'];
  onSetPage: ComponentProps<typeof Pagination>['onSetPage'];
  pagination: PaginationState;
  toolbarAfterSearchContent?: ReactNode;
  toolbarStartContent?: ReactNode;
};

const MigrationsTableToolbar: FC<MigrationsTableToolbarProps> = ({
  clearAllFilters,
  columnLayout,
  filterDefinitions,
  filters,
  handleSetFilters,
  hasMigrations,
  isLoaded,
  itemCount,
  loaded,
  migrationsTableUnfilteredData,
  onPerPageSelect,
  onSetPage,
  pagination,
  toolbarAfterSearchContent,
  toolbarStartContent,
}) => (
  <div className="list-managment-group">
    <KubevirtFilterToolbar
      clearAllFilters={clearAllFilters}
      columnLayout={columnLayout}
      data={migrationsTableUnfilteredData}
      filterDefinitions={filterDefinitions}
      filters={filters}
      loaded={loaded}
      onSetFilters={handleSetFilters}
      toolbarAfterSearchContent={toolbarAfterSearchContent}
      toolbarStartContent={toolbarStartContent}
    />
    {hasMigrations && isLoaded && (
      <Pagination
        className="list-managment-group__pagination"
        isLastFullPageShown
        itemCount={itemCount}
        onPerPageSelect={onPerPageSelect}
        onSetPage={onSetPage}
        page={pagination?.page}
        perPage={pagination?.perPage}
        perPageOptions={paginationDefaultValues}
      />
    )}
  </div>
);

export default MigrationsTableToolbar;
