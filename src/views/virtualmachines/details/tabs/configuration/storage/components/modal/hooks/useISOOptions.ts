import { useMemo } from 'react';

import usePVCs from '@kubevirt-utils/hooks/usePVCs';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';

type ISOOption = {
  children: string;
  value: string;
};

type UseISOOptionsReturn = {
  isoOptions: ISOOption[];
  pvcsLoaded: boolean;
};

export const useISOOptions = (namespace: string): UseISOOptionsReturn => {
  const [pvcs, pvcsLoaded] = usePVCs(namespace);

  const isoOptions: ISOOption[] = useMemo(() => {
    if (!pvcsLoaded || isEmpty(pvcs)) return [];

    return pvcs.map((pvc) => ({
      children: getName(pvc),
      value: getName(pvc),
    }));
  }, [pvcs, pvcsLoaded]);

  return {
    isoOptions,
    pvcsLoaded,
  };
};
