import { type FC } from 'react';

import {
  type V1beta1VirtualMachineClusterPreference,
  type V1beta1VirtualMachinePreference,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { type PreferenceOption } from '@kubevirt-utils/components/AddBootableVolumeModal/types';
import MutedTextSpan from '@kubevirt-utils/components/MutedTextSpan/MutedTextSpan';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import type { TableColumnWithOptionalIndex } from '@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettingsTableColumns';
import { type BootableVolume } from '@kubevirt-utils/resources/bootableresources/types';
import type { NamespacedResourceMap, ResourceMap } from '@kubevirt-utils/resources/shared/maps';
import { Skeleton } from '@patternfly/react-core';
import { type ThSortType } from '@patternfly/react-table/dist/esm/components/Table/base/types';
import {
  type BootVolumeTableRow,
  type OnSelectBootableVolume,
  type UseBootableVolumesValues,
} from '@virtualmachines/wizard/utils/types';

import BootableVolumeEmptyState from '../BootableVolumeEmptyState/BootableVolumeEmptyState';
import BootableVolumeTable from '../BootableVolumeTable/BootableVolumeTable';

type BootableVolumeListContentProps = {
  activeColumns: TableColumnWithOptionalIndex<BootableVolume>[];
  addVolumeNamespace?: string;
  bootableVolumesData: UseBootableVolumesValues;
  canCreateVolume: boolean;
  cluster?: string;
  displayVolumes: boolean;
  getSortType: (columnIndex: number) => ThSortType;
  isHeaderStuck: boolean;
  isManualFilterEmpty: boolean;
  isVolumeListEmpty: boolean;
  isVolumesLoaded: boolean;
  loadError?: Error;
  lockedPreference?: PreferenceOption;
  onCreateVolume: (volume: BootableVolume) => void;
  onDeleteVolume?: (volume: BootableVolume) => void;
  onSelectBootableVolume: OnSelectBootableVolume;
  onUploadStart?: (uploadKey: string) => void;
  preferenceName?: string;
  preferencesMap: ResourceMap<V1beta1VirtualMachineClusterPreference>;
  selectedTableRow?: BootVolumeTableRow;
  showNoBootSourceHint?: boolean;
  sortedPaginatedData: BootVolumeTableRow[];
  userPreferencesMap: NamespacedResourceMap<V1beta1VirtualMachinePreference>;
  volumeListNamespace: string;
};

const BootableVolumeListContent: FC<BootableVolumeListContentProps> = ({
  activeColumns,
  addVolumeNamespace,
  bootableVolumesData,
  canCreateVolume,
  cluster,
  displayVolumes,
  getSortType,
  isHeaderStuck,
  isManualFilterEmpty,
  isVolumeListEmpty,
  isVolumesLoaded,
  loadError,
  lockedPreference,
  onCreateVolume,
  onDeleteVolume,
  onSelectBootableVolume,
  onUploadStart,
  preferenceName,
  preferencesMap,
  selectedTableRow,
  showNoBootSourceHint,
  sortedPaginatedData,
  userPreferencesMap,
  volumeListNamespace,
}) => {
  const { t } = useKubevirtTranslation();

  return (
    <>
      {displayVolumes && !isManualFilterEmpty && (
        <BootableVolumeTable
          activeColumns={activeColumns}
          bootableVolumesData={bootableVolumesData}
          getSortType={getSortType}
          isHeaderStuck={isHeaderStuck}
          onSelectBootableVolume={onSelectBootableVolume}
          preferencesMap={preferencesMap}
          selectedTableRow={selectedTableRow}
          sortedPaginatedData={sortedPaginatedData}
          userPreferencesMap={userPreferencesMap}
          volumeListNamespace={volumeListNamespace}
        />
      )}
      {isVolumesLoaded && isVolumeListEmpty && (
        <BootableVolumeEmptyState
          canCreate={canCreateVolume}
          cluster={cluster}
          loadError={loadError}
          lockedPreference={lockedPreference}
          namespace={addVolumeNamespace}
          onCreateVolume={onCreateVolume}
          onDeleteVolume={onDeleteVolume}
          onUploadStart={onUploadStart}
          preferenceName={preferenceName}
          showNoBootSourceHint={showNoBootSourceHint}
        />
      )}
      {displayVolumes && isManualFilterEmpty && (
        <div className="pf-v6-u-text-align-center pf-v6-u-py-lg">
          <MutedTextSpan text={t('No results match the current filters')} />
        </div>
      )}
      {!isVolumesLoaded &&
        [1, 2, 3].map((key) => (
          <Skeleton
            className="pf-v6-u-my-md"
            key={key}
            screenreaderText={key === 1 ? t('Loading bootable volumes') : undefined}
          />
        ))}
    </>
  );
};

export default BootableVolumeListContent;
