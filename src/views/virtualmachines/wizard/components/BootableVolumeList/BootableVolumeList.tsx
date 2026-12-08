import { type FC, useCallback, useEffect, useRef, useState } from 'react';

import { ALL_PROJECTS } from '@kubevirt-utils/hooks/constants';
import { useCanListNamespaces } from '@kubevirt-utils/hooks/useCanListNamespaces';
import type { OnSetFilters } from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { Card } from '@patternfly/react-core';

import BootableVolumeListContent from './components/BootableVolumeListContent/BootableVolumeListContent';
import BootableVolumeListToolbar from './components/BootableVolumeListToolbar/BootableVolumeListToolbar';
import useBootableVolumesTableData from './hooks/useBootableVolumesTableData';
import usePreferencesData from './hooks/usePreferencesData';
import { type BootableVolumeListProps } from './types';
import {
  getEffectiveVolumeNamespace,
  getPaginationFromVolumeIndex,
  isSameTableRow,
} from './utils/utils';

import './BootableVolumeList.scss';

const BootableVolumeList: FC<BootableVolumeListProps> = ({
  addVolumeNamespace,
  bootableVolumesData,
  canCreateVolume,
  cluster,
  guestOperatingSystem,
  instanceTypesAndPreferencesData,
  loadError,
  lockedPreference,
  onCreateVolume,
  onDeleteVolume,
  onSelectBootableVolume,
  onUploadStart,
  onVolumeListNamespaceChange,
  selectedTableRow,
  showNoBootSourceHint,
  syncFiltersWithURL = true,
  volumeListNamespace,
}) => {
  const canListAllNamespaces = useCanListNamespaces();
  const navigatedSelectionKeyRef = useRef<string>();
  const effectiveNamespace =
    getEffectiveVolumeNamespace(volumeListNamespace, canListAllNamespaces) || ALL_PROJECTS;

  const { preferencesMap, userPreferencesLoaded, userPreferencesMap } = usePreferencesData(
    cluster,
    effectiveNamespace,
    instanceTypesAndPreferencesData.preferences,
  );

  const {
    activeColumns,
    clearAllFilters,
    columnLayout,
    data,
    filterDefinitions,
    filters,
    getSortType,
    isEmptyVolumes,
    isManualFilterEmpty,
    isPreferenceFilterEmpty,
    loadedColumns,
    onSetFilters,
    pagination,
    setPagination,
    sortedData,
    sortedPaginatedData,
    unfilteredData,
  } = useBootableVolumesTableData(
    effectiveNamespace,
    bootableVolumesData,
    preferencesMap,
    userPreferencesMap,
    guestOperatingSystem,
    syncFiltersWithURL,
  );

  const handleSetFilters: OnSetFilters = useCallback(
    (newFilters) => {
      onSetFilters(newFilters);
      setPagination((prev) => ({ ...prev, endIndex: prev.perPage, page: 1, startIndex: 0 }));
    },
    [onSetFilters, setPagination],
  );

  useEffect(() => {
    const selectionKey = selectedTableRow?.rowKey && `${cluster ?? ''}/${selectedTableRow.rowKey}`;

    if (!selectionKey) {
      navigatedSelectionKeyRef.current = undefined;
      return;
    }

    if (selectionKey === navigatedSelectionKeyRef.current) return;

    const selectedVolumeIndex = sortedData.findIndex((row) =>
      isSameTableRow(selectedTableRow, row),
    );

    if (selectedVolumeIndex < 0) return;

    setPagination(getPaginationFromVolumeIndex(selectedVolumeIndex));
    navigatedSelectionKeyRef.current = selectionKey;
  }, [cluster, selectedTableRow, setPagination, sortedData]);

  const isVolumesLoaded = bootableVolumesData.loaded && loadedColumns && userPreferencesLoaded;
  const displayVolumes = isVolumesLoaded && !isEmptyVolumes && !isPreferenceFilterEmpty;
  const isVolumeListEmpty = isEmptyVolumes || isPreferenceFilterEmpty;

  const [isHeaderStuck, setIsHeaderStuck] = useState(false);
  const handleTableScroll = useCallback<React.UIEventHandler<HTMLDivElement>>((event) => {
    setIsHeaderStuck(event.currentTarget.scrollTop > 0);
  }, []);

  return (
    <Card className="bootable-volume-list pf-v6-u-p-lg">
      <div className="bootable-volume-list__container">
        <BootableVolumeListToolbar
          clearAllFilters={clearAllFilters}
          columnLayout={columnLayout}
          data={data}
          displayVolumes={displayVolumes}
          effectiveNamespace={effectiveNamespace}
          filterDefinitions={filterDefinitions}
          filters={filters}
          loaded={bootableVolumesData.loaded}
          loadedColumns={loadedColumns}
          onSetFilters={handleSetFilters}
          onVolumeListNamespaceChange={onVolumeListNamespaceChange}
          pagination={pagination}
          setPagination={setPagination}
          unfilteredData={unfilteredData}
        />
        <div className="bootable-volume-list__table-wrapper" onScroll={handleTableScroll}>
          <BootableVolumeListContent
            activeColumns={activeColumns}
            addVolumeNamespace={addVolumeNamespace}
            bootableVolumesData={bootableVolumesData}
            canCreateVolume={canCreateVolume}
            cluster={cluster}
            displayVolumes={displayVolumes}
            getSortType={getSortType}
            isHeaderStuck={isHeaderStuck}
            isManualFilterEmpty={isManualFilterEmpty}
            isVolumeListEmpty={isVolumeListEmpty}
            isVolumesLoaded={isVolumesLoaded}
            loadError={loadError}
            lockedPreference={lockedPreference}
            onCreateVolume={onCreateVolume}
            onDeleteVolume={onDeleteVolume}
            onSelectBootableVolume={onSelectBootableVolume}
            onUploadStart={onUploadStart}
            preferenceName={guestOperatingSystem?.name}
            preferencesMap={preferencesMap}
            selectedTableRow={selectedTableRow}
            showNoBootSourceHint={showNoBootSourceHint}
            sortedPaginatedData={sortedPaginatedData}
            userPreferencesMap={userPreferencesMap}
            volumeListNamespace={effectiveNamespace}
          />
        </div>
      </div>
    </Card>
  );
};

export default BootableVolumeList;
