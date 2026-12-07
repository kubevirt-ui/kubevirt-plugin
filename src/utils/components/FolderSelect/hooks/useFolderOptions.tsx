import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useState } from 'react';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { VirtualMachineModelGroupVersionKind } from '@kubevirt-utils/models';
import { getLabel } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { universalComparator } from '@kubevirt-utils/utils/sortingUtils';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import type { SelectOptionProps } from '@patternfly/react-core';
import { FolderIcon } from '@patternfly/react-icons';
import { VM_FOLDER_LABEL } from '@virtualmachines/tree/utils/constants';

type UseFolderOptions = (
  namespace: string,
  cluster?: string,
) => [SelectOptionProps[], Dispatch<SetStateAction<SelectOptionProps[]>>];

const useFolderOptions: UseFolderOptions = (namespace, cluster) => {
  const [folders, setFolders] = useState<SelectOptionProps[]>();
  const [vms] = useK8sWatchData<V1VirtualMachine[]>({
    cluster,
    groupVersionKind: VirtualMachineModelGroupVersionKind,
    isList: true,
    namespace,
  });

  useEffect(() => {
    if (isEmpty(vms)) {
      setFolders([]);
      return;
    }

    const folderOptions = vms.reduce((uniqueValues, vm) => {
      const folderLabel = getLabel(vm, VM_FOLDER_LABEL);
      if (folderLabel && !uniqueValues.some((obj) => obj.value === folderLabel)) {
        uniqueValues.push({ children: folderLabel, icon: <FolderIcon />, value: folderLabel });
      }
      return uniqueValues;
    }, []);

    folderOptions.sort((a, b) => universalComparator(a.value, b.value));

    setFolders(folderOptions);
  }, [vms]);

  return [folders, setFolders];
};

export default useFolderOptions;
