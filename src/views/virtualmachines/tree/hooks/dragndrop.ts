import { VirtualMachineModel } from 'src/views/dashboard-extensions/utils';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { SINGLE_CLUSTER_KEY } from '@kubevirt-utils/resources/constants';
import { getLabel, getLabels, getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { escapeJsonPointerToken, isEmpty, kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { getCluster } from '@multicluster/helpers/selectors';
import { kubevirtK8sPatch } from '@multicluster/k8sRequests';
import { type TreeViewDataItem } from '@patternfly/react-core';
import { VM_FOLDER_LABEL } from '@virtualmachines/tree/utils/constants';

import {
  DRAG_N_DROP_LISTENERS,
  DROP_EFFECTS,
  NOT_ALLOWED_DRAG_TARGET_BACKGROUND_COLOR,
  REMOVE_DRAG_BACKGROUND_COLOR,
  VALID_DRAG_TARGET_BACKGROUND_COLOR,
} from './constants';
import { getVMFromElementID, isVMAloneInFolder } from './utils';

let draggingVM: null | V1VirtualMachine = null;
let isDraggingVMAloneInFolder = false;

export const changeVMFolder = (newFolder: string): Promise<V1VirtualMachine> =>
  kubevirtK8sPatch({
    cluster: getCluster(draggingVM),
    data: [
      ...(isEmpty(getLabels(draggingVM))
        ? [
            {
              op: 'add',
              path: `/metadata/labels`,
              value: {},
            },
          ]
        : []),
      {
        op: 'replace',
        path: `/metadata/labels/${escapeJsonPointerToken(VM_FOLDER_LABEL)}`,
        value: newFolder,
      },
    ],
    model: VirtualMachineModel,
    resource: draggingVM,
  });

const dragStartHandler = (event: DragEvent): void => {
  const target = event.target as HTMLElement;
  const elementId = target.id;
  event.dataTransfer.effectAllowed = 'all';

  target.style.backgroundColor = REMOVE_DRAG_BACKGROUND_COLOR;

  draggingVM = getVMFromElementID(elementId);
  isDraggingVMAloneInFolder = isVMAloneInFolder(draggingVM);
};

type RemoveListenerFunction = () => void;

export const addDragEventListener = (treeViewItem: TreeViewDataItem): RemoveListenerFunction => {
  const vmHTMLElement = document.getElementById(treeViewItem.id);

  if (!vmHTMLElement) return;

  vmHTMLElement.draggable = true;
  vmHTMLElement.addEventListener(DRAG_N_DROP_LISTENERS.DRAG_START, dragStartHandler);

  return () =>
    vmHTMLElement.removeEventListener(DRAG_N_DROP_LISTENERS.DRAG_START, dragStartHandler);
};

export const addDropEventListeners = (
  treeViewItem: TreeViewDataItem,
  removeGroupValue: (group: string) => void,
): RemoveListenerFunction => {
  const dropHTMLElement = document.getElementById(treeViewItem.id);

  const [_prefix, dropCluster, dropNamespace, folderName] = treeViewItem.id.split('/');

  if (!dropHTMLElement) return null;

  const dropHandler = (event: DragEvent): void => {
    event.stopPropagation();
    event.preventDefault();

    if (isDraggingVMAloneInFolder) {
      const sourceFolder = getLabel(draggingVM, VM_FOLDER_LABEL);
      removeGroupValue(sourceFolder);
    }
    changeVMFolder(folderName).catch((err) =>
      kubevirtConsole.error('Failed to change VM folder', err),
    );

    dropHTMLElement.style.backgroundColor = REMOVE_DRAG_BACKGROUND_COLOR;
  };

  const dragOverHandler = (event: DragEvent): void => {
    const dragClusterAllowed =
      dropCluster === SINGLE_CLUSTER_KEY || getCluster(draggingVM) === dropCluster;
    const dragAllowed = getNamespace(draggingVM) === dropNamespace && dragClusterAllowed;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = dragAllowed ? DROP_EFFECTS.MOVE : DROP_EFFECTS.NONE;

    dropHTMLElement.style.backgroundColor = dragAllowed
      ? VALID_DRAG_TARGET_BACKGROUND_COLOR
      : NOT_ALLOWED_DRAG_TARGET_BACKGROUND_COLOR;
  };

  const dragLeaveHandler = (event: DragEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    dropHTMLElement.style.backgroundColor = REMOVE_DRAG_BACKGROUND_COLOR;
  };

  dropHTMLElement.addEventListener(DRAG_N_DROP_LISTENERS.DROP, dropHandler);
  dropHTMLElement.addEventListener(DRAG_N_DROP_LISTENERS.DRAG_OVER, dragOverHandler);
  dropHTMLElement.addEventListener(DRAG_N_DROP_LISTENERS.DRAG_LEAVE, dragLeaveHandler);

  return () => {
    dropHTMLElement.removeEventListener(DRAG_N_DROP_LISTENERS.DROP, dropHandler);
    dropHTMLElement.removeEventListener(DRAG_N_DROP_LISTENERS.DRAG_OVER, dragOverHandler);
    dropHTMLElement.removeEventListener(DRAG_N_DROP_LISTENERS.DRAG_LEAVE, dragLeaveHandler);
  };
};
