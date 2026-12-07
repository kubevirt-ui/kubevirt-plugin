import { type FC, useMemo } from 'react';

import { type IoK8sApiBatchV1Job } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import KubevirtFilterToolbar from '@kubevirt-utils/components/KubevirtFilterToolbar/KubevirtFilterToolbar';
import KubevirtTablePagination from '@kubevirt-utils/components/KubevirtTable/components/KubevirtTablePagination';
import KubevirtTable from '@kubevirt-utils/components/KubevirtTable/KubevirtTable';
import { buildColumnLayout, getK8sRowId } from '@kubevirt-utils/components/KubevirtTable/utils';
import useKubevirtDataViewFilters from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/useKubevirtDataViewFilters';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useKubevirtTableColumns from '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtTableColumns';
import { COLUMN_MANAGEMENT_IDS } from '@kubevirt-utils/hooks/useKubevirtUserSettings/utils/const';
import usePaginationWithFilters from '@kubevirt-utils/hooks/usePagination/usePaginationWithFilters';
import { EXPORT_TABLE_KEYS } from '@kubevirt-utils/hooks/useTableExport/constants';
import { default as KubevirtTableExport } from '@kubevirt-utils/hooks/useTableExport/KubevirtTableExport';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import useIsACMPage from '@multicluster/useIsACMPage';
import { DocumentTitle, ListPageBody } from '@openshift-console/dynamic-plugin-sdk';
import { useHubClusterName } from '@stolostron/multicluster-sdk';

import { CHECKUPS_COLUMN_KEYS } from '../../utils/constants';
import { getJobByName } from '../../utils/utils';
import useCheckupsSelfValidationData from '../components/hooks/useCheckupsSelfValidationData';
import useCheckupsSelfValidationPermissions from '../components/hooks/useCheckupsSelfValidationPermissions';
import { getCheckupsSelfValidationListFilters } from '../utils/filters';
import {
  type CheckupsSelfValidationCallbacks,
  getCheckupsSelfValidationColumns,
} from './checkupsSelfValidationListDefinition';
import CheckupsSelfValidationListEmptyState from './CheckupsSelfValidationListEmptyState';

import '@kubevirt-utils/styles/list-managment-group.scss';

const CheckupsSelfValidationList: FC = () => {
  const { t } = useKubevirtTranslation();
  const isACMPage = useIsACMPage();
  const [hubClusterName] = useHubClusterName();

  const {
    clusterRoleBinding,
    isPermitted,
    isPermittedToInstall,
    loadError: permissionsLoadError,
    loading: loadingPermissions,
  } = useCheckupsSelfValidationPermissions();
  const { configMaps, error: dataError, jobs, loaded } = useCheckupsSelfValidationData();
  const error = dataError ?? permissionsLoadError;

  const filterDefinitions = useMemo(() => getCheckupsSelfValidationListFilters(t), [t]);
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
    () => getCheckupsSelfValidationColumns(t, isACMPage, jobs ?? [], hubClusterName),
    [t, isACMPage, jobs, hubClusterName],
  );

  const { activeColumnKeys, loaded: loadedColumns } = useKubevirtTableColumns({
    columnManagementID: COLUMN_MANAGEMENT_IDS.CHECKUPS_SELF_VALIDATION,
    columns,
  });

  const callbacks: CheckupsSelfValidationCallbacks = useMemo(
    () => ({
      getJobByName: (configMapName: string, exactMatch: boolean): IoK8sApiBatchV1Job[] =>
        getJobByName(jobs, configMapName, exactMatch),
    }),
    [jobs],
  );

  const columnLayout = useMemo(
    () =>
      buildColumnLayout(
        columns,
        activeColumnKeys,
        COLUMN_MANAGEMENT_IDS.CHECKUPS_SELF_VALIDATION,
        t('Checkups'),
      ),
    [columns, activeColumnKeys, t],
  );

  const isLoaded = loaded && !loadingPermissions && loadedColumns;

  const documentTitle = <DocumentTitle>{t('Checkups · Self validation')}</DocumentTitle>;

  if (isEmpty(configMaps) && isLoaded && !error) {
    return (
      <>
        {documentTitle}
        <CheckupsSelfValidationListEmptyState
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
              exportKey={EXPORT_TABLE_KEYS.SELF_VALIDATION_CHECKUPS}
              initialSortDirection="desc"
              initialSortKey={CHECKUPS_COLUMN_KEYS.START_TIME_CAMEL}
              loaded={isLoaded}
            />
          }
        />
        {!isEmpty(filteredData) && isLoaded && (
          <KubevirtTablePagination
            itemCount={filteredData?.length}
            onPerPageSelect={handlePerPageSelect}
            onSetPage={handleSetPage}
            pagination={pagination}
          />
        )}
      </div>
      <KubevirtTable
        activeColumnKeys={activeColumnKeys}
        ariaLabel={t('Self validation checkups table')}
        callbacks={callbacks}
        columns={columns}
        data={filteredData ?? []}
        dataTest="checkups-self-validation-table"
        fixedLayout
        getRowId={getK8sRowId}
        initialSortDirection="desc"
        initialSortKey={CHECKUPS_COLUMN_KEYS.START_TIME_CAMEL}
        loaded={isLoaded}
        loadError={error}
        noDataMsg={t('No self validation checkups found')}
        pagination={pagination}
        persistSortInUrl
        unfilteredData={configMaps}
      />
    </ListPageBody>
  );
};

export default CheckupsSelfValidationList;
