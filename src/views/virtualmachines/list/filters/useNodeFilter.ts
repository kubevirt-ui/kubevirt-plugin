import { useMemo } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import {
  type KubevirtFilter,
  KubevirtFilterLayout,
} from '@kubevirt-utils/hooks/useKubevirtDataViewFilters/types';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getVMINodeName } from '@kubevirt-utils/resources/vmi/utils/selectors';
import { VirtualMachineRowFilterType } from '@virtualmachines/utils/constants';
import { getVMIFromMapper, type VMIMapper } from '@virtualmachines/utils/mappers';

import { getNodes } from './utils';

const useNodeFilter = (vmiMapper: VMIMapper): KubevirtFilter<V1VirtualMachine> => {
  const { t } = useKubevirtTranslation();

  const options = useMemo(
    () => getNodes(vmiMapper).map((node) => ({ label: node, value: node })),
    [vmiMapper],
  );

  return useMemo(
    () => ({
      categoryLabel: t('Node'),
      filterLayout: KubevirtFilterLayout.SELECT,
      id: VirtualMachineRowFilterType.Node,
      match: (obj: V1VirtualMachine, selected: string[]): boolean => {
        const nodeName = getVMINodeName(getVMIFromMapper(vmiMapper, obj));
        return selected.includes(nodeName);
      },
      options,
    }),
    [t, options, vmiMapper],
  );
};

export default useNodeFilter;
