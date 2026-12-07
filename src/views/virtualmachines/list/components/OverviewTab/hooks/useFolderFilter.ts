import { useMemo } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import useQuery from '@kubevirt-utils/hooks/useQuery';
import { getLabel } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { VM_FOLDER_LABEL } from '@virtualmachines/tree/utils/constants';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';
import { getVmNames } from '@virtualmachines/utils/utils';

type UseFolderFilterResult = {
  filteredVMs: V1VirtualMachine[];
  vmNames: string[] | undefined;
};

const useFolderFilter = (vms: undefined | V1VirtualMachine[]): UseFolderFilterResult => {
  const queryParams = useQuery();

  const folderNames = useMemo(
    () => queryParams.getAll(VirtualMachineRowFilterType.Group).filter(Boolean),
    [queryParams],
  );

  const filteredVMs = useMemo(() => {
    if (isEmpty(folderNames) || !vms) return vms ?? [];
    return vms.filter((vm) => folderNames.includes(getLabel(vm, VM_FOLDER_LABEL)));
  }, [vms, folderNames]);

  const vmNames = useMemo(() => {
    if (isEmpty(folderNames)) return undefined;

    return getVmNames(filteredVMs);
  }, [filteredVMs, folderNames]);

  return { filteredVMs, vmNames };
};

export default useFolderFilter;
