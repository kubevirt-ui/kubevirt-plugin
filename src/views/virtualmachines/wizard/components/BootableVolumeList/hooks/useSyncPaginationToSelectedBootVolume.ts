import { useEffect, useRef } from 'react';

import type { PaginationState } from '@kubevirt-utils/hooks/usePagination/utils/types';
import type { BootVolumeTableRow } from '@virtualmachines/wizard/utils/types';

import { getPaginationFromVolumeIndex, isSameTableRow } from '../utils/utils';

type UseSyncPaginationToSelectedBootVolumeArgs = {
  cluster?: string;
  selectedTableRow?: BootVolumeTableRow;
  setPagination: (
    value: ((prevState: PaginationState) => PaginationState) | PaginationState,
  ) => void;
  sortedData: BootVolumeTableRow[];
};

const useSyncPaginationToSelectedBootVolume = ({
  cluster,
  selectedTableRow,
  setPagination,
  sortedData,
}: UseSyncPaginationToSelectedBootVolumeArgs): void => {
  const navigatedSelectionKeyRef = useRef<string>();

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
};

export default useSyncPaginationToSelectedBootVolume;
