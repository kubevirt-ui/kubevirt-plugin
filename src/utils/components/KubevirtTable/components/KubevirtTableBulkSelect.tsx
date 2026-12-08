import { type ReactElement } from 'react';

import {
  getBulkSelectedItems,
  type GetItemId,
} from '@kubevirt-utils/components/KubevirtTable/utils/getBulkSelectedItems';
import { type PaginationState } from '@kubevirt-utils/hooks/usePagination/utils/types';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { BulkSelect } from '@patternfly/react-component-groups';

type KubevirtTableBulkSelectProps<T> = {
  'data-test'?: string;
  filteredItems: T[];
  getItemId: GetItemId<T>;
  pagination: PaginationState;
  selectedItems: T[];
  setSelectedItems: (items: T[]) => void;
};

const KubevirtTableBulkSelect = <T,>({
  'data-test': dataTest,
  filteredItems,
  getItemId,
  pagination,
  selectedItems,
  setSelectedItems,
}: KubevirtTableBulkSelectProps<T>): ReactElement => {
  const currentPageItems = filteredItems.slice(pagination.startIndex, pagination.endIndex);
  const selectedIds = new Set(selectedItems.map((item) => getItemId(item)));

  const isPageSelected =
    !isEmpty(currentPageItems) &&
    currentPageItems.every((item) => selectedIds.has(getItemId(item)));
  const isPagePartiallySelected =
    !isPageSelected && currentPageItems.some((item) => selectedIds.has(getItemId(item)));

  return (
    <BulkSelect
      canSelectAll
      data-test={dataTest}
      onSelect={(value) =>
        setSelectedItems(
          getBulkSelectedItems({
            allItems: filteredItems,
            currentPageItems,
            getItemId,
            selectedItems,
            value,
          }),
        )
      }
      pageCount={currentPageItems.length}
      pagePartiallySelected={isPagePartiallySelected}
      pageSelected={isPageSelected}
      selectedCount={selectedItems.length}
      totalCount={filteredItems.length}
    />
  );
};

export default KubevirtTableBulkSelect;
