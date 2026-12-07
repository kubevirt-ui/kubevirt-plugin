import { type JSX, useMemo } from 'react';

import { type IoK8sApiBatchV1Job } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import KubevirtFilterToolbar from '@kubevirt-utils/components/KubevirtFilterToolbar/KubevirtFilterToolbar';
import KubevirtTable from '@kubevirt-utils/components/KubevirtTable/KubevirtTable';
import { buildColumnLayout, getK8sRowId } from '@kubevirt-utils/components/KubevirtTable/utils';
import { ALL_NAMESPACES_SESSION_KEY } from '@kubevirt-utils/hooks/constants';
import useActiveNamespace from '@kubevirt-utils/hooks/useActiveNamespace';
import useKubevirtDataViewFilters from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/useKubevirtDataViewFilters';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useKubevirtTableColumns from '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtTableColumns';
import { COLUMN_MANAGEMENT_IDS } from '@kubevirt-utils/hooks/useKubevirtUserSettings/utils/const';
import usePaginationWithFilters from '@kubevirt-utils/hooks/usePagination/usePaginationWithFilters';
import { paginationDefaultValues } from '@kubevirt-utils/hooks/usePagination/utils/constants';
import { EXPORT_TABLE_KEYS } from '@kubevirt-utils/hooks/useTableExport/constants';
import { default as KubevirtTableExport } from '@kubevirt-utils/hooks/useTableExport/KubevirtTableExport';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import useIsACMPage from '@multicluster/useIsACMPage';
import { DocumentTitle, ListPageBody } from '@openshift-console/dynamic-plugin-sdk';
import { Pagination } from '@patternfly/react-core';
import { useHubClusterName } from '@stolostron/multicluster-sdk';

import { getJobByName } from '../../utils/utils';
import useCheckupsStorageData from '../components/hooks/useCheckupsStorageData';
import { useCheckupsStoragePermissions } from '../components/hooks/useCheckupsStoragePermissions';
import { getFilters } from '../utils/filters';
import {
  type CheckupsStorageCallbacks,
  getCheckupsStorageColumns,
} from './checkupsStorageListDefinition';
import CheckupsStorageListEmptyState from './CheckupsStorageListEmptyState';

import '@kubevirt-utils/styles/list-managment-group.scss';

const CheckupsStorageList = (): JSX.Element => {
  const { t } = useKubevirtTranslation();
  const namespace = useActiveNamespace();
  const isACMPage = useIsACMPage();
  const [hubClusterName] = useHubClusterName();
  const showNamespace = namespace === ALL_NAMESPACES_SESSION_KEY;

  const {
    clusterRoleBinding,
    isPermitted,
    isPermittedToInstall,
    loading: loadingPermissions,
  } = useCheckupsStoragePermissions();
  const { configMaps, error, jobs, loaded } = useCheckupsStorageData();

  const filterDefinitions = useMemo(() => getFilters(t, jobs ?? []), [t, jobs]);
  const { clearAllFilters, filteredData, filters, onSetFilters } = useKubevirtDataViewFilters({
    data: configMaps ?? [],
    filterDefinitions,
  });

  const {
    handleFilterChange: handleSetFilters,
    handlePerPageSelect,
    handleSetPage,
    pagination,
  } = usePaginationWithFilters(filteredData?.length ?? 0, onSetFilters);

  const columns = useMemo(
    () => getCheckupsStorageColumns(t, isACMPage, showNamespace, hubClusterName),
    [t, isACMPage, showNamespace, hubClusterName],
  );

  const { activeColumnKeys, loaded: loadedColumns } = useKubevirtTableColumns({
    columnManagementID: COLUMN_MANAGEMENT_IDS.CHECKUPS_STORAGE,
    columns,
  });

  const callbacks: CheckupsStorageCallbacks = useMemo(
    () => ({
      getJobByName: (configMapName: string): IoK8sApiBatchV1Job[] =>
        getJobByName(jobs, configMapName),
    }),
    [jobs],
  );

  const isLoaded = loaded && !loadingPermissions && loadedColumns;

  const columnLayout = useMemo(
    () =>
      buildColumnLayout(
        columns,
        activeColumnKeys,
        COLUMN_MANAGEMENT_IDS.CHECKUPS_STORAGE,
        t('Checkups'),
      ),
    [columns, activeColumnKeys, t],
  );

  const documentTitle = <DocumentTitle>{t('Checkups · Storage')}</DocumentTitle>;

  if (isEmpty(configMaps) && isLoaded && !error) {
    return (
      <>
        {documentTitle}
        <CheckupsStorageListEmptyState
          clusterRoleBinding={clusterRoleBinding}
          isPermitted={isPermitted}
          isPermittedToInstall={isPermittedToInstall}
          loadingPermissions={loadingPermissions}
        />
      </>
    );
  }

  return (
    <ListPageBody>
      {documentTitle}
      <div className="list-managment-group">
        <KubevirtFilterToolbar
          clearAllFilters={clearAllFilters}
          columnLayout={columnLayout}
          data={configMaps}
          filterDefinitions={filterDefinitions}
          filters={filters}
          loaded={isLoaded}
          onSetFilters={handleSetFilters}
          toolbarEndContent={
            <KubevirtTableExport
              activeColumnKeys={activeColumnKeys}
              callbacks={callbacks}
              columns={columns}
              data={filteredData ?? []}
              exportKey={EXPORT_TABLE_KEYS.STORAGE_CHECKUPS}
              loaded={isLoaded}
            />
          }
        />
        {!isEmpty(filteredData) && isLoaded && (
          <Pagination
            className="list-managment-group__pagination"
            isLastFullPageShown
            itemCount={filteredData?.length}
            onPerPageSelect={handlePerPageSelect}
            onSetPage={handleSetPage}
            page={pagination?.page}
            perPage={pagination?.perPage}
            perPageOptions={paginationDefaultValues}
          />
        )}
      </div>
      <KubevirtTable
        activeColumnKeys={activeColumnKeys}
        ariaLabel={t('Storage checkups table')}
        callbacks={callbacks}
        columns={columns}
        data={filteredData ?? []}
        dataTest="checkups-storage-table"
        fixedLayout
        getRowId={getK8sRowId}
        loaded={isLoaded}
        loadError={error}
        noDataMsg={t('No storage checkups found')}
        pagination={pagination}
        persistSortInUrl
        unfilteredData={configMaps}
      />
    </ListPageBody>
  );
};

export default CheckupsStorageList;
