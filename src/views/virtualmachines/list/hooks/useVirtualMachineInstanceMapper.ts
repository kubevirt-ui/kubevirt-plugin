import { useMemo } from 'react';

import { VirtualMachineInstanceModelGroupVersionKind } from '@kubevirt-ui-ext/kubevirt-api/console';
import { type V1VirtualMachineInstance } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getClusterKey } from '@kubevirt-utils/resources/shared/maps';
import { useAccessibleResources } from '@virtualmachines/search/hooks/useAccessibleResources';
import { type VMIMapper } from '@virtualmachines/utils/mappers';

type UseVirtualMachineInstanceMapperResult = {
  vmiMapper: VMIMapper;
  vmisLoaded: boolean;
};

export const useVirtualMachineInstanceMapper = (): UseVirtualMachineInstanceMapperResult => {
  const { loaded: vmisLoaded, resources: vmis } = useAccessibleResources<V1VirtualMachineInstance>({
    groupVersionKind: VirtualMachineInstanceModelGroupVersionKind,
  });

  const vmiMapper: VMIMapper = useMemo(() => {
    return (Array.isArray(vmis) ? vmis : [])?.reduce(
      (acc, vmi) => {
        const name = vmi?.metadata?.name;
        const namespace = vmi?.metadata?.namespace;
        const cluster = getClusterKey(vmi);
        if (!acc.mapper[cluster]) {
          acc.mapper[cluster] = {};
        }
        if (!acc.mapper[cluster][namespace]) {
          acc.mapper[cluster][namespace] = {};
        }
        acc.mapper[cluster][namespace][name] = vmi;
        const nodeName = vmi?.status?.nodeName;
        if (nodeName && !acc?.nodeNames?.[nodeName]) {
          acc.nodeNames[nodeName] = {
            id: nodeName,
            title: nodeName,
          };
        }
        return acc;
      },
      { mapper: {}, nodeNames: {} },
    );
  }, [vmis]);

  return { vmiMapper, vmisLoaded };
};
