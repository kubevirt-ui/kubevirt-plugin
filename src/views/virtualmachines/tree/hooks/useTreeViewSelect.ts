import type { MouseEvent } from 'react';
import { useCallback, useState } from 'react';

import { logTreeViewAction } from '@kubevirt-utils/extensions/telemetry/multicluster';
import { TELEMETRY_TREE_VIEW_ACTION } from '@kubevirt-utils/extensions/telemetry/utils/property-constants';

import type { TreeViewDataItemWithHref } from '../utils/utils';
import useNavigateTreeItemHref from './useNavigateTreeItemHref';

const useTreeViewSelect = (): [
  selected: TreeViewDataItemWithHref,
  onSelect: (_event: MouseEvent, treeViewItem: TreeViewDataItemWithHref) => void,
  setSelected: (item: TreeViewDataItemWithHref) => void,
] => {
  const [selected, setSelected] = useState<TreeViewDataItemWithHref>(null);
  const navigateTreeItemHref = useNavigateTreeItemHref();

  const onSelect = useCallback(
    (_event: MouseEvent, treeViewItem: TreeViewDataItemWithHref) => {
      setSelected(treeViewItem);
      logTreeViewAction(
        treeViewItem.href ? TELEMETRY_TREE_VIEW_ACTION.NAVIGATE : TELEMETRY_TREE_VIEW_ACTION.FILTER,
      );

      if (treeViewItem.href) {
        navigateTreeItemHref(treeViewItem.href);
      }
    },
    [navigateTreeItemHref],
  );

  return [selected, onSelect, setSelected];
};

export default useTreeViewSelect;
